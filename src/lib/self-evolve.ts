// ============================================================================
// Self-Evolving Context Engine
// Tracks model performance over time, detects patterns, and auto-generates
// optimized context hints that are injected into LLM prompts. Ships all
// evolution events to Datadog so you can watch the model "learn" in real-time.
// ============================================================================

import { getObsBuffer, ObsEntry } from './datadog';

// ── Types ────────────────────────────────────────────────────────────────────

export interface PerformanceProfile {
  action: string;
  totalCalls: number;
  successRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  avgPromptTokens: number;
  avgCompletionTokens: number;
  commonErrors: { error: string; count: number }[];
  trend: 'improving' | 'degrading' | 'stable';
  lastUpdated: string;
}

export interface EvolutionEvent {
  id: string;
  timestamp: string;
  trigger: 'error_spike' | 'latency_spike' | 'token_optimization' | 'pattern_detected' | 'periodic_review' | 'manual';
  description: string;
  actionTaken: string;
  beforeMetrics: { errorRate: number; avgLatency: number; avgTokens: number };
  afterMetrics?: { errorRate: number; avgLatency: number; avgTokens: number };
  contextDelta: string; // What was added/changed in the context
}

export interface ContextAdaptation {
  action: string;
  hint: string;
  reason: string;
  addedAt: string;
  expiresAt: string | null; // null = permanent
  effectiveness: number; // 0-1 score
}

// ── State ────────────────────────────────────────────────────────────────────

const MAX_EVOLUTION_HISTORY = 100;
const MAX_ADAPTATIONS = 50;

const evolutionHistory: EvolutionEvent[] = [];
const activeAdaptations: ContextAdaptation[] = [];
const performanceProfiles: Map<string, PerformanceProfile> = new Map();

// Rolling window for trend detection (last N snapshots per action)
const trendSnapshots: Map<string, { ts: number; errorRate: number; avgLatency: number }[]> = new Map();

let lastEvolveRun = 0;
const EVOLVE_INTERVAL_MS = 30_000; // Re-evaluate every 30 seconds

// ── Core Engine ──────────────────────────────────────────────────────────────

/**
 * Run the self-evolution engine. Called after every LLM call.
 * Analyzes recent performance, detects anomalies, and generates
 * context adaptations that will be injected into future prompts.
 */
export function evolve(): void {
  const now = Date.now();
  if (now - lastEvolveRun < EVOLVE_INTERVAL_MS) return;
  lastEvolveRun = now;

  const entries = getObsBuffer();
  if (entries.length < 3) return; // Need minimum data

  // 1. Update performance profiles
  updateProfiles(entries);

  // 2. Detect anomalies and generate adaptations
  detectErrorSpikes(entries);
  detectLatencySpikes(entries);
  optimizeTokenUsage(entries);
  detectPatterns(entries);

  // 3. Expire old adaptations
  expireAdaptations();

  // 4. Log evolution event to console (Datadog picks this up via dd-trace)
  console.log('[SELF_EVOLVE] Evolution cycle complete', JSON.stringify({
    profiles: performanceProfiles.size,
    activeAdaptations: activeAdaptations.length,
    totalEvolutionEvents: evolutionHistory.length,
  }));
}

function updateProfiles(entries: ObsEntry[]): void {
  // Group by action type
  const byAction: Record<string, ObsEntry[]> = {};
  for (const e of entries) {
    const action = (e.meta.action as string) || e.type;
    if (!byAction[action]) byAction[action] = [];
    byAction[action].push(e);
  }

  for (const [action, items] of Object.entries(byAction)) {
    const total = items.length;
    const successes = items.filter(e => e.status === 'success').length;
    const successRate = total > 0 ? +(successes / total).toFixed(3) : 1;
    const latencies = items.map(e => e.latencyMs).sort((a, b) => a - b);
    const avgLatency = Math.round(latencies.reduce((s, l) => s + l, 0) / total);
    const p95Idx = Math.floor(total * 0.95);
    const p95Latency = latencies[p95Idx] || latencies[latencies.length - 1] || 0;

    const promptTokens = items
      .map(e => (e.meta.promptTokens as number) || 0)
      .filter(t => t > 0);
    const completionTokens = items
      .map(e => (e.meta.completionTokens as number) || 0)
      .filter(t => t > 0);

    const avgPromptTokens = promptTokens.length > 0
      ? Math.round(promptTokens.reduce((s, t) => s + t, 0) / promptTokens.length)
      : 0;
    const avgCompletionTokens = completionTokens.length > 0
      ? Math.round(completionTokens.reduce((s, t) => s + t, 0) / completionTokens.length)
      : 0;

    // Aggregate errors
    const errorMap: Record<string, number> = {};
    for (const e of items.filter(i => i.status === 'error' && i.error)) {
      const key = e.error!.slice(0, 100);
      errorMap[key] = (errorMap[key] || 0) + 1;
    }
    const commonErrors = Object.entries(errorMap)
      .map(([error, count]) => ({ error, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Trend detection
    const snapshots = trendSnapshots.get(action) || [];
    snapshots.push({ ts: Date.now(), errorRate: 1 - successRate, avgLatency });
    if (snapshots.length > 20) snapshots.shift();
    trendSnapshots.set(action, snapshots);

    let trend: 'improving' | 'degrading' | 'stable' = 'stable';
    if (snapshots.length >= 3) {
      const recent = snapshots.slice(-3);
      const older = snapshots.slice(0, Math.max(1, snapshots.length - 3));
      const recentAvgError = recent.reduce((s, r) => s + r.errorRate, 0) / recent.length;
      const olderAvgError = older.reduce((s, r) => s + r.errorRate, 0) / older.length;
      if (recentAvgError < olderAvgError - 0.05) trend = 'improving';
      else if (recentAvgError > olderAvgError + 0.05) trend = 'degrading';
    }

    performanceProfiles.set(action, {
      action,
      totalCalls: total,
      successRate,
      avgLatencyMs: avgLatency,
      p95LatencyMs: p95Latency,
      avgPromptTokens,
      avgCompletionTokens,
      commonErrors,
      trend,
      lastUpdated: new Date().toISOString(),
    });
  }
}

// ── Anomaly Detectors ────────────────────────────────────────────────────────

function detectErrorSpikes(entries: ObsEntry[]): void {
  // Check recent window (last 10 calls) vs overall
  const recent = entries.slice(-10);
  const recentErrors = recent.filter(e => e.status === 'error').length;
  const recentErrorRate = recentErrors / recent.length;

  const allErrors = entries.filter(e => e.status === 'error').length;
  const overallErrorRate = allErrors / entries.length;

  if (recentErrorRate > 0.3 && recentErrorRate > overallErrorRate + 0.15) {
    // Error spike detected!
    const recentErrorMsgs = recent
      .filter(e => e.status === 'error' && e.error)
      .map(e => e.error!)
      .slice(0, 3);

    const hint = `CAUTION: Recent error spike detected (${(recentErrorRate * 100).toFixed(0)}% error rate in last 10 calls). Common errors: ${recentErrorMsgs.join('; ')}. Be more careful with responses. If you encounter issues, provide graceful fallbacks rather than failing silently.`;

    addAdaptation({
      action: '*', // applies to all actions
      hint,
      reason: `Error rate spiked to ${(recentErrorRate * 100).toFixed(0)}% (baseline: ${(overallErrorRate * 100).toFixed(0)}%)`,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 min TTL
    });

    pushEvolutionEvent({
      trigger: 'error_spike',
      description: `Error rate spiked to ${(recentErrorRate * 100).toFixed(0)}% in recent calls`,
      actionTaken: 'Added cautionary context to system prompt',
      contextDelta: hint,
      beforeMetrics: {
        errorRate: overallErrorRate,
        avgLatency: Math.round(entries.reduce((s, e) => s + e.latencyMs, 0) / entries.length),
        avgTokens: 0,
      },
    });
  }
}

function detectLatencySpikes(entries: ObsEntry[]): void {
  const recent = entries.slice(-5);
  const avgRecentLatency = recent.reduce((s, e) => s + e.latencyMs, 0) / recent.length;
  const overallAvgLatency = entries.reduce((s, e) => s + e.latencyMs, 0) / entries.length;

  if (avgRecentLatency > overallAvgLatency * 2 && avgRecentLatency > 5000) {
    const hint = `PERFORMANCE NOTE: System is experiencing elevated latency (avg ${Math.round(avgRecentLatency)}ms vs normal ${Math.round(overallAvgLatency)}ms). Keep responses concise to reduce processing time. Prioritize directness over elaboration.`;

    addAdaptation({
      action: '*',
      hint,
      reason: `Latency spike: ${Math.round(avgRecentLatency)}ms avg (2x+ baseline)`,
      expiresAt: new Date(Date.now() + 3 * 60 * 1000).toISOString(), // 3 min TTL
    });

    pushEvolutionEvent({
      trigger: 'latency_spike',
      description: `Avg latency spiked to ${Math.round(avgRecentLatency)}ms (baseline: ${Math.round(overallAvgLatency)}ms)`,
      actionTaken: 'Added conciseness directive to system prompt',
      contextDelta: hint,
      beforeMetrics: {
        errorRate: entries.filter(e => e.status === 'error').length / entries.length,
        avgLatency: Math.round(overallAvgLatency),
        avgTokens: 0,
      },
    });
  }
}

function optimizeTokenUsage(entries: ObsEntry[]): void {
  const llmEntries = entries.filter(e => e.type === 'llm');
  if (llmEntries.length < 5) return;

  const avgTokens = llmEntries.reduce((s, e) => {
    return s + ((e.meta.promptTokens as number) || 0) + ((e.meta.completionTokens as number) || 0);
  }, 0) / llmEntries.length;

  // If average total tokens > 1000, suggest optimization
  if (avgTokens > 1000) {
    const existing = activeAdaptations.find(a => a.reason.includes('token optimization'));
    if (!existing) {
      const hint = `TOKEN OPTIMIZATION: Average token usage is ${Math.round(avgTokens)} per call. Aim for concise, structured responses. Use bullet points instead of paragraphs. Avoid restating the question.`;

      addAdaptation({
        action: '*',
        hint,
        reason: `token optimization: avg ${Math.round(avgTokens)} tokens/call`,
        expiresAt: null, // permanent until tokens go down
      });

      pushEvolutionEvent({
        trigger: 'token_optimization',
        description: `Token usage averaging ${Math.round(avgTokens)} per call — optimizing`,
        actionTaken: 'Added token optimization directive',
        contextDelta: hint,
        beforeMetrics: {
          errorRate: entries.filter(e => e.status === 'error').length / entries.length,
          avgLatency: Math.round(entries.reduce((s, e) => s + e.latencyMs, 0) / entries.length),
          avgTokens: Math.round(avgTokens),
        },
      });
    }
  }
}

function detectPatterns(entries: ObsEntry[]): void {
  // Detect if certain action types always fail
  const byAction: Record<string, { success: number; total: number }> = {};
  for (const e of entries) {
    const a = (e.meta.action as string) || e.type;
    if (!byAction[a]) byAction[a] = { success: 0, total: 0 };
    byAction[a].total++;
    if (e.status === 'success') byAction[a].success++;
  }

  for (const [action, stats] of Object.entries(byAction)) {
    if (stats.total >= 3 && stats.success / stats.total < 0.5) {
      const existing = activeAdaptations.find(a => a.action === action && a.reason.includes('pattern'));
      if (!existing) {
        const hint = `KNOWN ISSUE: The "${action}" action type has a ${((1 - stats.success / stats.total) * 100).toFixed(0)}% failure rate (${stats.total - stats.success}/${stats.total} calls failed). Consider providing simpler, more targeted queries for this action type.`;

        addAdaptation({
          action,
          hint,
          reason: `pattern: ${action} has ${((1 - stats.success / stats.total) * 100).toFixed(0)}% failure rate`,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        });

        pushEvolutionEvent({
          trigger: 'pattern_detected',
          description: `Action "${action}" has persistent failures (${stats.total - stats.success}/${stats.total})`,
          actionTaken: `Added failure-aware context for "${action}" action`,
          contextDelta: hint,
          beforeMetrics: {
            errorRate: 1 - stats.success / stats.total,
            avgLatency: 0,
            avgTokens: 0,
          },
        });
      }
    }
  }
}

// ── Adaptation Management ────────────────────────────────────────────────────

function addAdaptation(params: {
  action: string;
  hint: string;
  reason: string;
  expiresAt: string | null;
}): void {
  // Deduplicate: don't add if we already have an identical hint
  const exists = activeAdaptations.find(a => a.reason === params.reason);
  if (exists) return;

  activeAdaptations.push({
    action: params.action,
    hint: params.hint,
    reason: params.reason,
    addedAt: new Date().toISOString(),
    expiresAt: params.expiresAt,
    effectiveness: 0.5, // starts neutral
  });

  if (activeAdaptations.length > MAX_ADAPTATIONS) {
    activeAdaptations.shift();
  }
}

function expireAdaptations(): void {
  const now = new Date().toISOString();
  for (let i = activeAdaptations.length - 1; i >= 0; i--) {
    if (activeAdaptations[i].expiresAt && activeAdaptations[i].expiresAt! < now) {
      activeAdaptations.splice(i, 1);
    }
  }
}

function pushEvolutionEvent(params: Omit<EvolutionEvent, 'id' | 'timestamp'>): void {
  const event: EvolutionEvent = {
    id: `evo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    ...params,
  };
  evolutionHistory.push(event);
  if (evolutionHistory.length > MAX_EVOLUTION_HISTORY) {
    evolutionHistory.shift();
  }

  console.log('[SELF_EVOLVE_EVENT]', JSON.stringify({
    trigger: event.trigger,
    description: event.description,
    action: event.actionTaken,
  }));
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Get the self-evolution context that should be injected into the system prompt.
 * Returns a string block with all active adaptations relevant to the given action.
 */
export function getEvolutionContext(action?: string): string {
  const relevant = activeAdaptations.filter(
    a => a.action === '*' || a.action === action,
  );

  if (relevant.length === 0) return '';

  const lines = [
    '\n--- SELF-EVOLUTION CONTEXT (auto-generated from performance data) ---',
    ...relevant.map(a => `• ${a.hint}`),
    `--- ${relevant.length} active adaptation(s) | ${evolutionHistory.length} total evolution events ---\n`,
  ];

  return lines.join('\n');
}

/**
 * Get all performance profiles for dashboard/observability.
 */
export function getPerformanceProfiles(): PerformanceProfile[] {
  return Array.from(performanceProfiles.values());
}

/**
 * Get the full evolution history (for the observability endpoint).
 */
export function getEvolutionHistory(): EvolutionEvent[] {
  return [...evolutionHistory];
}

/**
 * Get active context adaptations (for the observability endpoint).
 */
export function getActiveAdaptations(): ContextAdaptation[] {
  return [...activeAdaptations];
}

/**
 * Get a complete evolution summary for Datadog / MCP tool.
 */
export function getEvolutionSummary(): {
  totalEvolutionEvents: number;
  activeAdaptations: number;
  profiles: PerformanceProfile[];
  recentEvolutions: EvolutionEvent[];
  adaptations: ContextAdaptation[];
} {
  return {
    totalEvolutionEvents: evolutionHistory.length,
    activeAdaptations: activeAdaptations.length,
    profiles: getPerformanceProfiles(),
    recentEvolutions: evolutionHistory.slice(-20),
    adaptations: getActiveAdaptations(),
  };
}

/**
 * Manually trigger an evolution event (e.g., from admin/debug).
 */
export function manualEvolve(description: string, contextDelta: string): void {
  addAdaptation({
    action: '*',
    hint: contextDelta,
    reason: `manual: ${description}`,
    expiresAt: null,
  });

  pushEvolutionEvent({
    trigger: 'manual',
    description,
    actionTaken: 'Manual context adaptation applied',
    contextDelta,
    beforeMetrics: { errorRate: 0, avgLatency: 0, avgTokens: 0 },
  });
}
