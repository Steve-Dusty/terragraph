'use client';

import { useState, useCallback } from 'react';
import { Network, Check, X, Loader2, Zap } from 'lucide-react';

interface KGTestButtonProps {
  itemId: string;
  itemType: 'pin' | 'slack' | 'poster' | 'location' | 'testsprite-prd';
  itemName?: string;
  feedPRD?: boolean;
  /** Compact mode for small image containers */
  compact?: boolean;
  /** Accent color override */
  accentColor?: string;
  /** Position override: 'top-right' (default) or 'top-left' */
  position?: 'top-right' | 'top-left';
}

type TestState = 'idle' | 'testing' | 'success' | 'error';

export default function KGTestButton({
  itemId,
  itemType,
  itemName,
  feedPRD = false,
  compact = false,
  accentColor,
  position = 'top-right',
}: KGTestButtonProps) {
  const [state, setState] = useState<TestState>('idle');
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

  const runTest = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (state === 'testing') return;

    setState('testing');
    setResult(null);

    try {
      const res = await fetch('/api/test-kg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, itemType, itemName, feedPRD }),
      });

      const data = await res.json();
      setResult(data);
      setState(data.allChecksPassed ? 'success' : 'error');

      // Auto-reset to idle after 4s
      setTimeout(() => {
        setState('idle');
      }, 4000);
    } catch (err) {
      setState('error');
      setResult({ error: err instanceof Error ? err.message : 'Network error' });
      setTimeout(() => setState('idle'), 4000);
    }
  }, [itemId, itemType, itemName, feedPRD, state]);

  const accent = accentColor || '#00d4ff';
  const size = compact ? 16 : 20;
  const iconSize = compact ? 8 : 10;

  const bgColors: Record<TestState, string> = {
    idle: 'rgba(0,0,0,0.6)',
    testing: 'rgba(0,0,0,0.75)',
    success: 'rgba(16,185,129,0.85)',
    error: 'rgba(239,68,68,0.85)',
  };

  const borderColors: Record<TestState, string> = {
    idle: `${accent}60`,
    testing: `${accent}80`,
    success: 'rgba(16,185,129,0.6)',
    error: 'rgba(239,68,68,0.6)',
  };

  return (
    <div
      className="absolute z-20"
      style={{
        top: compact ? 4 : 6,
        ...(position === 'top-right' ? { right: compact ? 4 : 6 } : { left: compact ? 4 : 6 }),
      }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <button
        onClick={runTest}
        disabled={state === 'testing'}
        className="flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-110 active:scale-95"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: bgColors[state],
          border: `1px solid ${borderColors[state]}`,
          backdropFilter: 'blur(8px)',
          boxShadow: state === 'success'
            ? '0 0 8px rgba(16,185,129,0.4)'
            : state === 'error'
              ? '0 0 8px rgba(239,68,68,0.4)'
              : `0 0 4px ${accent}30`,
          animation: state === 'testing' ? 'kg-test-pulse 1s ease-in-out infinite' : undefined,
        }}
        title={`Test KG connection for ${itemName || itemId}`}
      >
        {state === 'idle' && <Network size={iconSize} color={accent} />}
        {state === 'testing' && <Loader2 size={iconSize} color={accent} className="animate-spin" />}
        {state === 'success' && <Check size={iconSize} color="#fff" strokeWidth={3} />}
        {state === 'error' && <X size={iconSize} color="#fff" strokeWidth={3} />}
      </button>

      {/* Tooltip */}
      {showTooltip && (state === 'success' || state === 'error') && result && (
        <div
          className={`absolute mt-1 p-2 rounded ${position === 'top-right' ? 'right-0' : 'left-0'}`}
          style={{
            width: 220,
            background: 'rgba(10,14,26,0.95)',
            border: `1px solid ${state === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
            backdropFilter: 'blur(16px)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
            zIndex: 100,
          }}
        >
          {/* Header */}
          <div className="flex items-center gap-1.5 mb-1.5">
            {state === 'success' ? (
              <Zap size={8} color="#10b981" />
            ) : (
              <X size={8} color="#ef4444" />
            )}
            <span
              style={{
                fontSize: 7,
                fontWeight: 700,
                letterSpacing: 2,
                color: state === 'success' ? '#10b981' : '#ef4444',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {state === 'success' ? 'KG CONNECTED' : 'KG ERROR'}
            </span>
            <span
              style={{
                fontSize: 7,
                color: 'rgba(255,255,255,0.35)',
                fontFamily: "'JetBrains Mono', monospace",
                marginLeft: 'auto',
              }}
            >
              {(result as { latencyMs?: number })?.latencyMs || 0}ms
            </span>
          </div>

          {/* Details */}
          {(result as { kgDetails?: string })?.kgDetails && (
            <p style={{ fontSize: 8, color: 'rgba(255,255,255,0.6)', lineHeight: 1.4, marginBottom: 4 }}>
              {(result as { kgDetails: string }).kgDetails}
            </p>
          )}

          {/* Checks */}
          {(result as { checks?: Record<string, boolean> })?.checks && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {Object.entries((result as { checks: Record<string, boolean> }).checks).map(([key, passed]) => (
                <span
                  key={key}
                  style={{
                    fontSize: 6,
                    fontFamily: "'JetBrains Mono', monospace",
                    padding: '1px 4px',
                    borderRadius: 2,
                    background: passed ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                    color: passed ? '#10b981' : '#ef4444',
                    border: `1px solid ${passed ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                    letterSpacing: 0.5,
                  }}
                >
                  {passed ? '✓' : '✗'} {key.replace(/([A-Z])/g, ' $1').toUpperCase()}
                </span>
              ))}
            </div>
          )}

          {/* PRD feedback indicator */}
          {(result as { prdIngestion?: { success: boolean; featuresIngested?: number; testCasesIngested?: number } })?.prdIngestion && (
            <div style={{ marginTop: 4, padding: '2px 4px', background: 'rgba(167,139,250,0.1)', borderRadius: 2, border: '1px solid rgba(167,139,250,0.2)' }}>
              <span style={{ fontSize: 6, fontFamily: "'JetBrains Mono', monospace", color: '#a78bfa', letterSpacing: 1 }}>
                PRD FED BACK: {(result as { prdIngestion: { featuresIngested: number } }).prdIngestion.featuresIngested} features, {(result as { prdIngestion: { testCasesIngested: number } }).prdIngestion.testCasesIngested} tests
              </span>
            </div>
          )}
        </div>
      )}

      {/* Idle tooltip */}
      {showTooltip && state === 'idle' && (
        <div
          className={`absolute mt-1 px-2 py-1 rounded whitespace-nowrap ${position === 'top-right' ? 'right-0' : 'left-0'}`}
          style={{
            background: 'rgba(10,14,26,0.9)',
            border: `1px solid ${accent}30`,
            backdropFilter: 'blur(12px)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            zIndex: 100,
          }}
        >
          <span style={{ fontSize: 7, fontFamily: "'JetBrains Mono', monospace", color: accent, letterSpacing: 1 }}>
            TEST KG CONNECTION{feedPRD ? ' + FEED PRD' : ''}
          </span>
        </div>
      )}

      <style>{`
        @keyframes kg-test-pulse {
          0%, 100% { box-shadow: 0 0 4px ${accent}30; }
          50% { box-shadow: 0 0 12px ${accent}60; }
        }
      `}</style>
    </div>
  );
}
