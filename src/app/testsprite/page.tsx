'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  FlaskConical, CheckCircle2, XCircle, Clock, Play, ArrowLeft,
  ChevronDown, ChevronRight, Terminal, FileCode2, BarChart3,
  Zap, RefreshCw, ExternalLink, Activity, Code2, AlertTriangle,
  Loader2, Network,
} from 'lucide-react';
import Link from 'next/link';

/* ─── Types ─────────────────────────────────────────────────── */
interface TestResult {
  testId: string;
  title: string;
  description: string;
  code: string;
  testStatus: 'PASSED' | 'FAILED' | 'RUNNING';
  testError: string;
  testType: string;
  created: string;
  modified: string;
}

interface TestPlanItem {
  id: string;
  title: string;
  description: string;
}

interface Stats {
  total: number;
  passed: number;
  failed: number;
  passRate: number;
}

interface TestSpriteData {
  stats: Stats;
  testResults: TestResult[];
  testPlan: TestPlanItem[];
  prd: any;
  codeFiles: Record<string, string>;
  codeSummary: string;
  config: any;
  timestamp: string;
}

/* ─── Helpers ───────────────────────────────────────────────── */
const ACCENT = '#00d4ff';
const GREEN = '#10b981';
const RED = '#ef4444';
const AMBER = '#f59e0b';
const PURPLE = '#a78bfa';

function isKGTest(test: TestResult): boolean {
  return test.testType === 'KG_CONNECTION' || test.title.startsWith('KG-');
}

function extractEndpoint(title: string): string {
  if (title.startsWith('KG-')) return '/api/test-kg';
  const match = title.match(/(?:post|get|put|delete|patch)\s+(api\s+\S+)/i);
  if (match) return '/' + match[1].replace(/\s+/g, '/');
  return '';
}

function extractMethod(title: string): string {
  if (title.startsWith('KG-')) return 'KG';
  const match = title.match(/^(TC\d+)-(post|get|put|delete|patch)/i);
  return match ? match[2].toUpperCase() : 'POST';
}

function getMethodColor(method: string) {
  switch (method) {
    case 'GET': return '#10b981';
    case 'POST': return '#3b82f6';
    case 'PUT': return '#f59e0b';
    case 'DELETE': return '#ef4444';
    case 'KG': return PURPLE;
    default: return ACCENT;
  }
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/* ─── Main Page ─────────────────────────────────────────────── */
export default function TestSpriteDashboard() {
  const [data, setData] = useState<TestSpriteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedTest, setExpandedTest] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'results' | 'code' | 'plan' | 'prd'>('results');
  const [filter, setFilter] = useState<'all' | 'passed' | 'failed' | 'kg'>('all');
  const [rerunning, setRerunning] = useState(false);
  const [liveLog, setLiveLog] = useState<string[]>([]);
  const logRef = useRef<HTMLDivElement>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/testsprite-results');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); // auto-refresh every 5s
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    // Override overflow for this page
    document.documentElement.style.overflow = 'auto';
    document.body.style.overflow = 'auto';
    document.documentElement.style.height = 'auto';
    document.body.style.height = 'auto';
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.documentElement.style.height = '';
      document.body.style.height = '';
    };
  }, []);

  const kgTestCount = data?.testResults?.filter((t) => isKGTest(t)).length || 0;

  const filteredTests = data?.testResults?.filter((t) => {
    if (filter === 'passed') return t.testStatus === 'PASSED';
    if (filter === 'failed') return t.testStatus === 'FAILED';
    if (filter === 'kg') return isKGTest(t);
    return true;
  }) || [];

  /* ─── Loading / Error ───────────────────────────────────── */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0e1a' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <FlaskConical size={40} color={ACCENT} className="animate-pulse" />
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full animate-ping" style={{ background: ACCENT }} />
          </div>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: 3, color: 'rgba(255,255,255,0.5)' }}>
            LOADING TEST RESULTS
          </span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0e1a' }}>
        <div className="flex flex-col items-center gap-4 p-8 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <AlertTriangle size={32} color={RED} />
          <p style={{ color: RED, fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
            {error || 'No test data available'}
          </p>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>
            Run TestSprite tests first, then refresh this page.
          </p>
          <Link href="/" className="mt-2 px-4 py-2 rounded-lg text-xs" style={{ background: `${ACCENT}20`, color: ACCENT, border: `1px solid ${ACCENT}30` }}>
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { stats, testResults, testPlan, prd, codeFiles } = data;

  return (
    <div className="min-h-screen" style={{ background: '#0a0e1a', color: 'rgba(255,255,255,0.92)' }}>
      {/* ─── Top Nav ─────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-50 flex items-center justify-between px-6 py-3"
        style={{
          background: 'rgba(10,14,26,0.92)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 text-xs transition-colors hover:opacity-80" style={{ color: 'rgba(255,255,255,0.5)' }}>
            <ArrowLeft size={14} /> Back
          </Link>
          <div className="flex items-center gap-2">
            <FlaskConical size={18} color={ACCENT} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 700, letterSpacing: 2, color: ACCENT }}>
              TESTSPRITE
            </span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: 1 }}>
              deep-environment
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'rgba(255,255,255,0.3)', letterSpacing: 1 }}>
            LAST RUN: {formatTime(data.timestamp)}
          </span>
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all hover:scale-105"
            style={{ background: `${ACCENT}15`, color: ACCENT, border: `1px solid ${ACCENT}25` }}
          >
            <RefreshCw size={11} /> Refresh
          </button>
        </div>
      </header>

      {/* ─── Stats Bar ────────────────────────────────────────── */}
      <div
        className="mx-6 mt-4 rounded-xl p-5 grid grid-cols-5 gap-4"
        style={{
          background: 'rgba(15,20,35,0.7)',
          border: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <StatCard label="TOTAL TESTS" value={stats.total} icon={<FlaskConical size={16} />} color={ACCENT} />
        <StatCard label="PASSED" value={stats.passed} icon={<CheckCircle2 size={16} />} color={GREEN} />
        <StatCard label="FAILED" value={stats.failed} icon={<XCircle size={16} />} color={RED} />
        <StatCard label="KG TESTS" value={kgTestCount} icon={<Network size={16} />} color={PURPLE} />
        <StatCard label="PASS RATE" value={`${stats.passRate}%`} icon={<BarChart3 size={16} />} color={stats.passRate >= 80 ? GREEN : stats.passRate >= 50 ? AMBER : RED} />

        {/* Pass rate bar */}
        <div className="col-span-5 mt-1">
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <div
              className="h-full rounded-full transition-all duration-1000 ease-out"
              style={{
                width: `${stats.passRate}%`,
                background: `linear-gradient(90deg, ${GREEN}, ${stats.passRate >= 80 ? GREEN : stats.passRate >= 50 ? AMBER : RED})`,
                boxShadow: `0 0 12px ${stats.passRate >= 80 ? GREEN : stats.passRate >= 50 ? AMBER : RED}40`,
              }}
            />
          </div>
          <div className="flex justify-between mt-1.5">
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: 'rgba(255,255,255,0.25)', letterSpacing: 1 }}>0%</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: 'rgba(255,255,255,0.25)', letterSpacing: 1 }}>100%</span>
          </div>
        </div>
      </div>

      {/* ─── Tab Bar ──────────────────────────────────────────── */}
      <div className="mx-6 mt-4 flex gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
        {(['results', 'code', 'plan', 'prd'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-xs font-medium transition-all"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 10,
              letterSpacing: 1.5,
              background: activeTab === tab ? `${ACCENT}15` : 'transparent',
              color: activeTab === tab ? ACCENT : 'rgba(255,255,255,0.4)',
              border: activeTab === tab ? `1px solid ${ACCENT}30` : '1px solid transparent',
            }}
          >
            {tab === 'results' && <Activity size={12} />}
            {tab === 'code' && <Code2 size={12} />}
            {tab === 'plan' && <FileCode2 size={12} />}
            {tab === 'prd' && <Zap size={12} />}
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {/* ─── Content ──────────────────────────────────────────── */}
      <div className="mx-6 mt-4 mb-8">
        {activeTab === 'results' && (
          <div>
            {/* Filter buttons */}
            <div className="flex items-center gap-2 mb-4">
              {(['all', 'passed', 'failed', 'kg'] as const).map((f) => {
                const filterColor = f === 'passed' ? GREEN : f === 'failed' ? RED : f === 'kg' ? PURPLE : ACCENT;
                const filterLabel = f === 'all' ? `ALL (${stats.total})`
                  : f === 'passed' ? `✓ PASSED (${stats.passed})`
                  : f === 'failed' ? `✗ FAILED (${stats.failed})`
                  : `⬡ KG TESTS (${kgTestCount})`;
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className="px-3 py-1.5 rounded-md text-xs transition-all"
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 9,
                      letterSpacing: 1,
                      background: filter === f ? `${filterColor}15` : 'rgba(255,255,255,0.03)',
                      color: filter === f ? filterColor : 'rgba(255,255,255,0.4)',
                      border: `1px solid ${filter === f ? `${filterColor}30` : 'rgba(255,255,255,0.05)'}`,
                    }}
                  >
                    {filterLabel}
                  </button>
                );
              })}
            </div>

            {/* Test list */}
            <div className="space-y-3">
              {filteredTests.map((test, idx) => {
                const isExpanded = expandedTest === test.testId;
                const isPassed = test.testStatus === 'PASSED';
                const isKG = isKGTest(test);
                const method = extractMethod(test.title);
                const endpoint = extractEndpoint(test.title);
                const statusColor = isKG ? (isPassed ? PURPLE : RED) : (isPassed ? GREEN : RED);
                const tcId = isKG
                  ? test.title.match(/^(KG-[A-Z]+)/)?.[1] || 'KG'
                  : (test.title.match(/^(TC\d+)/)?.[1] || `TC${String(idx + 1).padStart(3, '0')}`);

                return (
                  <div
                    key={test.testId}
                    className="rounded-xl overflow-hidden transition-all duration-300"
                    style={{
                      background: 'rgba(15,20,35,0.6)',
                      border: `1px solid ${isExpanded ? `${statusColor}30` : 'rgba(255,255,255,0.05)'}`,
                      boxShadow: isExpanded ? `0 0 20px ${statusColor}10` : 'none',
                    }}
                  >
                    {/* Test header row */}
                    <button
                      onClick={() => setExpandedTest(isExpanded ? null : test.testId)}
                      className="w-full flex items-center gap-4 px-5 py-4 text-left transition-all hover:bg-white/[0.02]"
                    >
                      {/* Expand arrow */}
                      <div className="transition-transform" style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>
                        <ChevronRight size={14} color="rgba(255,255,255,0.3)" />
                      </div>

                      {/* Status indicator */}
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{
                          background: `${statusColor}15`,
                          border: `1px solid ${statusColor}25`,
                          ...(isKG && isPassed ? { boxShadow: `0 0 8px ${PURPLE}30` } : {}),
                        }}
                      >
                        {isKG ? (
                          <Network size={14} color={isPassed ? PURPLE : RED} />
                        ) : isPassed ? (
                          <CheckCircle2 size={14} color={GREEN} />
                        ) : (
                          <XCircle size={14} color={RED} />
                        )}
                      </div>

                      {/* TC ID */}
                      <span
                        className="flex-shrink-0 px-2 py-0.5 rounded text-xs"
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 10,
                          fontWeight: 700,
                          background: `${statusColor}10`,
                          color: statusColor,
                          border: `1px solid ${statusColor}20`,
                          letterSpacing: 1,
                        }}
                      >
                        {tcId}
                      </span>

                      {/* Method badge */}
                      <span
                        className="flex-shrink-0 px-2 py-0.5 rounded text-xs"
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 9,
                          fontWeight: 700,
                          background: `${getMethodColor(method)}15`,
                          color: getMethodColor(method),
                          border: `1px solid ${getMethodColor(method)}25`,
                        }}
                      >
                        {method}
                      </span>

                      {/* Endpoint */}
                      <span
                        className="flex-shrink-0 text-xs"
                        style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: 'rgba(255,255,255,0.6)' }}
                      >
                        {endpoint}
                      </span>

                      {/* Title */}
                      <span className="flex-1 text-xs truncate" style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11 }}>
                        {test.title.replace(/^TC\d+-/, '')}
                      </span>

                      {/* Time */}
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'rgba(255,255,255,0.25)' }}>
                        {formatTime(test.modified)}
                      </span>

                      {/* Status text */}
                      <span
                        className="flex-shrink-0 px-3 py-1 rounded-full text-xs font-bold"
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 9,
                          letterSpacing: 1.5,
                          background: `${statusColor}15`,
                          color: statusColor,
                        }}
                      >
                        {isKG ? (isPassed ? 'KG ✓' : 'KG ✗') : (isPassed ? 'PASSED' : 'FAILED')}
                      </span>
                    </button>

                    {/* Expanded detail panel */}
                    {isExpanded && (
                      <div className="px-5 pb-5 space-y-4" style={{ borderTop: `1px solid ${statusColor}15` }}>
                        {/* Description */}
                        <div className="pt-4">
                          <label style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: `${ACCENT}80`, letterSpacing: 2, fontWeight: 700 }}>
                            DESCRIPTION
                          </label>
                          <p className="mt-1" style={{ fontSize: 12, lineHeight: 1.6, color: 'rgba(255,255,255,0.6)' }}>
                            {test.description}
                          </p>
                        </div>

                        {/* Error block (if failed) */}
                        {test.testError && (
                          <div>
                            <label style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: `${RED}80`, letterSpacing: 2, fontWeight: 700 }}>
                              ERROR TRACEBACK
                            </label>
                            <pre
                              className="mt-1 p-4 rounded-lg overflow-x-auto"
                              style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: 11,
                                lineHeight: 1.7,
                                color: RED,
                                background: `${RED}08`,
                                border: `1px solid ${RED}15`,
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-word',
                              }}
                            >
                              {test.testError}
                            </pre>
                          </div>
                        )}

                        {/* Code block */}
                        <div>
                          <label style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: `${isKG ? PURPLE : ACCENT}80`, letterSpacing: 2, fontWeight: 700 }}>
                            {isKG ? 'KG CONNECTION TEST' : 'TEST CODE (PYTHON)'}
                          </label>
                          <pre
                            className="mt-1 p-4 rounded-lg overflow-x-auto"
                            style={{
                              fontFamily: "'JetBrains Mono', monospace",
                              fontSize: 11,
                              lineHeight: 1.7,
                              color: 'rgba(255,255,255,0.7)',
                              background: 'rgba(0,0,0,0.3)',
                              border: '1px solid rgba(255,255,255,0.05)',
                              maxHeight: 500,
                              overflowY: 'auto',
                            }}
                          >
                            {formatPythonCode(test.code)}
                          </pre>
                        </div>

                        {/* External link */}
                        <div className="flex gap-2">
                          {isKG ? (
                            <span
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
                              style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: 9,
                                letterSpacing: 1,
                                background: `${PURPLE}10`,
                                color: PURPLE,
                                border: `1px solid ${PURPLE}20`,
                              }}
                            >
                              <Network size={10} /> Knowledge Graph Integration Test
                            </span>
                          ) : (
                            <a
                              href={`https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/${test.testId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all hover:scale-105"
                              style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: 9,
                                letterSpacing: 1,
                                background: 'rgba(255,255,255,0.04)',
                                color: 'rgba(255,255,255,0.5)',
                                border: '1px solid rgba(255,255,255,0.06)',
                              }}
                            >
                              <ExternalLink size={10} /> View on TestSprite
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Terminal size={14} color={ACCENT} />
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: 2, color: ACCENT }}>
                GENERATED TEST FILES
              </span>
            </div>
            {Object.entries(codeFiles).map(([filename, code]) => (
              <CodeFileBlock key={filename} filename={filename} code={code} />
            ))}
          </div>
        )}

        {activeTab === 'plan' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <FileCode2 size={14} color={ACCENT} />
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: 2, color: ACCENT }}>
                TEST PLAN ({testPlan.length} CASES)
              </span>
            </div>
            {testPlan.map((item, idx) => {
              const matchingResult = testResults.find((r) => r.title.includes(item.id.toLowerCase().replace('tc', 'TC')));
              const status = matchingResult?.testStatus;

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl"
                  style={{
                    background: 'rgba(15,20,35,0.6)',
                    border: `1px solid ${status === 'PASSED' ? `${GREEN}20` : status === 'FAILED' ? `${RED}20` : 'rgba(255,255,255,0.05)'}`,
                  }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span
                      className="px-2 py-0.5 rounded"
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 10,
                        fontWeight: 700,
                        background: `${ACCENT}15`,
                        color: ACCENT,
                        letterSpacing: 1,
                      }}
                    >
                      {item.id}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>
                      {item.title}
                    </span>
                    {status && (
                      <span
                        className="ml-auto px-2 py-0.5 rounded-full text-xs"
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 8,
                          letterSpacing: 1,
                          background: `${status === 'PASSED' ? GREEN : RED}15`,
                          color: status === 'PASSED' ? GREEN : RED,
                        }}
                      >
                        {status}
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 11, lineHeight: 1.6, color: 'rgba(255,255,255,0.5)' }}>
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'prd' && prd && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Zap size={14} color={ACCENT} />
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: 2, color: ACCENT }}>
                PRODUCT REQUIREMENTS DOCUMENT
              </span>
            </div>

            {/* PRD Meta */}
            <div className="p-4 rounded-xl" style={{ background: 'rgba(15,20,35,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="grid grid-cols-2 gap-3">
                <PRDField label="PROJECT" value={prd.meta?.project || 'deep-environment'} />
                <PRDField label="VERSION" value={prd.meta?.version || '1.0'} />
                <PRDField label="FRAMEWORK" value={prd.meta?.framework || 'Next.js'} />
                <PRDField label="LANGUAGE" value={prd.meta?.language || 'TypeScript'} />
              </div>
            </div>

            {/* Core Goals */}
            {prd.core_goals && (
              <div className="p-4 rounded-xl" style={{ background: 'rgba(15,20,35,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <label style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: `${GREEN}80`, letterSpacing: 2, fontWeight: 700 }}>
                  CORE GOALS
                </label>
                <ul className="mt-2 space-y-1.5">
                  {prd.core_goals.map((goal: string, i: number) => (
                    <li key={i} className="flex items-start gap-2" style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
                      <span style={{ color: GREEN, flexShrink: 0 }}>▸</span>
                      {goal}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Features */}
            {prd.features && (
              <div className="space-y-3">
                <label style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: `${ACCENT}80`, letterSpacing: 2, fontWeight: 700 }}>
                  FEATURES ({prd.features.length})
                </label>
                {prd.features.map((feature: any, i: number) => (
                  <div key={i} className="p-4 rounded-xl" style={{ background: 'rgba(15,20,35,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center"
                        style={{ background: `${ACCENT}15`, fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: ACCENT, fontWeight: 700 }}
                      >
                        {i + 1}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>
                        {feature.name}
                      </span>
                    </div>
                    {feature.description && (
                      <p style={{ fontSize: 11, lineHeight: 1.6, color: 'rgba(255,255,255,0.5)', marginLeft: 32 }}>
                        {feature.description}
                      </p>
                    )}
                    {feature.user_flows && feature.user_flows.length > 0 && (
                      <div style={{ marginLeft: 32, marginTop: 8 }}>
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 8, color: 'rgba(255,255,255,0.3)', letterSpacing: 1 }}>
                          USER FLOWS
                        </span>
                        {feature.user_flows.map((flow: any, j: number) => (
                          <div key={j} className="mt-1 p-2 rounded" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.03)' }}>
                            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)' }}>{flow.name || flow}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Sub-Components ──────────────────────────────────────────── */

function StatCard({ label, value, icon, color }: { label: string; value: number | string; icon: React.ReactNode; color: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: `${color}08`, border: `1px solid ${color}15` }}>
      <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${color}15` }}>
        <div style={{ color }}>{icon}</div>
      </div>
      <div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color, lineHeight: 1 }}>
          {value}
        </div>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 7, letterSpacing: 2, color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>
          {label}
        </div>
      </div>
    </div>
  );
}

function CodeFileBlock({ filename, code }: { filename: string; code: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: 'rgba(15,20,35,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all hover:bg-white/[0.02]"
      >
        <div style={{ transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
          <ChevronRight size={12} color="rgba(255,255,255,0.3)" />
        </div>
        <Code2 size={13} color={ACCENT} />
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>
          {filename}
        </span>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9, color: 'rgba(255,255,255,0.2)', marginLeft: 'auto' }}>
          {code.split('\n').length} lines
        </span>
      </button>
      {expanded && (
        <pre
          className="px-4 pb-4 overflow-x-auto"
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 11,
            lineHeight: 1.7,
            color: 'rgba(255,255,255,0.65)',
            maxHeight: 500,
            overflowY: 'auto',
          }}
        >
          {formatPythonCode(code)}
        </pre>
      )}
    </div>
  );
}

function PRDField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 7, color: 'rgba(255,255,255,0.3)', letterSpacing: 2 }}>
        {label}
      </span>
      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>{value}</p>
    </div>
  );
}

/* ─── Code Formatting ─────────────────────────────────────────── */
function formatPythonCode(code: string): string {
  // Clean up escaped newlines from JSON
  return code.replace(/\\n/g, '\n').replace(/\\t/g, '  ').replace(/\\"/g, '"');
}
