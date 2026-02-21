import { NextResponse } from 'next/server';
import { getObsBuffer, getObsStats } from '@/lib/datadog';
import {
  getEvolutionSummary,
  getPerformanceProfiles,
  getEvolutionHistory,
  getActiveAdaptations,
} from '@/lib/self-evolve';

export async function GET() {
  const stats = getObsStats();
  const recentCalls = getObsBuffer().slice(-50).reverse();
  const evolution = getEvolutionSummary();
  const profiles = getPerformanceProfiles();
  const adaptations = getActiveAdaptations();
  const history = getEvolutionHistory().slice(-30).reverse();

  return NextResponse.json({
    service: 'deep-environment',
    timestamp: new Date().toISOString(),
    stats,
    recentCalls,
    models: {
      text: 'minimax.minimax-m2.1 (Bedrock)',
      speech: 'speech-2.8-hd (MiniMax)',
      narration: 'gpt-4o-mini (OpenAI)',
      posters: 'gemini-3-pro-image-preview (Google)',
    },
    // ── Self-Evolution Data ──────────────────────────────────────────────
    selfEvolution: {
      totalEvolutionEvents: evolution.totalEvolutionEvents,
      activeAdaptations: evolution.activeAdaptations,
      performanceProfiles: profiles,
      recentEvolutions: history,
      currentAdaptations: adaptations,
      status: evolution.activeAdaptations > 0 ? 'adapting' : 'stable',
      description: evolution.activeAdaptations > 0
        ? `Model is actively self-evolving with ${evolution.activeAdaptations} context adaptation(s). ${evolution.totalEvolutionEvents} total evolution events recorded.`
        : 'Model context is stable. No anomalies detected.',
    },
  });
}
