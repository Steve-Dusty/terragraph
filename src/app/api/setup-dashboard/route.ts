import { NextResponse } from 'next/server';

/**
 * POST /api/setup-dashboard
 * Creates a Datadog dashboard via the Datadog API with all Deep Environment
 * observability panels: LLM metrics, TTS, narration, posters, self-evolution.
 * Call this once to bootstrap your dashboard.
 */
export async function POST(req: Request) {
  const apiKey = process.env.DD_API_KEY;
  const ddSite = process.env.DD_SITE || 'us5.datadoghq.com';

  // Application key can be passed in body or env
  let appKey = process.env.DD_APP_KEY || '';
  try {
    const body = await req.json().catch(() => ({}));
    if (body.appKey) appKey = body.appKey;
  } catch {}

  if (!apiKey) {
    return NextResponse.json({ error: 'DD_API_KEY not set' }, { status: 500 });
  }
  if (!appKey) {
    return NextResponse.json({
      error: 'DD_APP_KEY required. Create one at https://us5.datadoghq.com/organization-settings/application-keys then pass it as {"appKey":"your-key"} in the request body or set DD_APP_KEY in .env',
    }, { status: 400 });
  }

  const dashboard = {
    title: 'Deep Environment — Self-Evolving AI Observatory',
    description:
      'Real-time observability for all AI/ML models including LLM, TTS, narration, poster generation, and self-evolution context adaptations.',
    layout_type: 'ordered',
    widgets: [
      // ── Row 1: Overview ──────────────────────────────────────────────────
      {
        definition: {
          title: '🧠 LLM Calls (count)',
          type: 'query_value',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'sum:deep_env.llm.calls{service:deep-environment}.as_count()',
                },
              ],
              response_format: 'scalar',
              formulas: [{ formula: 'query1' }],
            },
          ],
          autoscale: true,
          precision: 0,
        },
      },
      {
        definition: {
          title: '❌ LLM Errors (count)',
          type: 'query_value',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'sum:deep_env.llm.errors{service:deep-environment}.as_count()',
                },
              ],
              response_format: 'scalar',
              formulas: [{ formula: 'query1' }],
            },
          ],
          autoscale: true,
          precision: 0,
        },
      },
      {
        definition: {
          title: '🔊 TTS Calls (count)',
          type: 'query_value',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'sum:deep_env.tts.calls{service:deep-environment}.as_count()',
                },
              ],
              response_format: 'scalar',
              formulas: [{ formula: 'query1' }],
            },
          ],
          autoscale: true,
          precision: 0,
        },
      },
      {
        definition: {
          title: '🧬 Evolution Events (count)',
          type: 'query_value',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'sum:deep_env.evolution.events{service:deep-environment}.as_count()',
                },
              ],
              response_format: 'scalar',
              formulas: [{ formula: 'query1' }],
            },
          ],
          autoscale: true,
          precision: 0,
        },
      },

      // ── Row 2: Latency Timeseries ────────────────────────────────────────
      {
        definition: {
          title: '⏱️ LLM Latency Over Time',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'avg:deep_env.llm.latency_ms{service:deep-environment}',
                },
              ],
              response_format: 'timeseries',
              formulas: [{ formula: 'query1', alias: 'Avg Latency (ms)' }],
              display_type: 'line',
              style: { palette: 'cool', line_type: 'solid', line_width: 'normal' },
            },
          ],
        },
      },
      {
        definition: {
          title: '🔊 TTS Latency Over Time',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'avg:deep_env.tts.latency_ms{service:deep-environment}',
                },
              ],
              response_format: 'timeseries',
              formulas: [{ formula: 'query1', alias: 'Avg TTS Latency (ms)' }],
              display_type: 'line',
              style: { palette: 'warm', line_type: 'solid', line_width: 'normal' },
            },
          ],
        },
      },

      // ── Row 3: Token Usage ───────────────────────────────────────────────
      {
        definition: {
          title: '🪙 Token Usage Over Time',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'prompt',
                  query: 'avg:deep_env.llm.prompt_tokens{service:deep-environment}',
                },
                {
                  data_source: 'metrics',
                  name: 'completion',
                  query: 'avg:deep_env.llm.completion_tokens{service:deep-environment}',
                },
              ],
              response_format: 'timeseries',
              formulas: [
                { formula: 'prompt', alias: 'Prompt Tokens' },
                { formula: 'completion', alias: 'Completion Tokens' },
              ],
              display_type: 'bars',
              style: { palette: 'purple' },
            },
          ],
        },
      },
      {
        definition: {
          title: '📊 Total Tokens per Call',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'avg:deep_env.llm.total_tokens{service:deep-environment}',
                },
              ],
              response_format: 'timeseries',
              formulas: [{ formula: 'query1', alias: 'Total Tokens / Call' }],
              display_type: 'line',
              style: { palette: 'dog_classic' },
            },
          ],
        },
      },

      // ── Row 4: Error Rate & Call Volume ──────────────────────────────────
      {
        definition: {
          title: '🚨 Error Rate (LLM)',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'errors',
                  query: 'sum:deep_env.llm.errors{service:deep-environment}.as_count()',
                },
                {
                  data_source: 'metrics',
                  name: 'calls',
                  query: 'sum:deep_env.llm.calls{service:deep-environment}.as_count()',
                },
              ],
              response_format: 'timeseries',
              formulas: [
                { formula: 'errors / calls * 100', alias: 'Error Rate (%)' },
              ],
              display_type: 'line',
              style: { palette: 'warm', line_type: 'solid', line_width: 'thick' },
            },
          ],
        },
      },
      {
        definition: {
          title: '📈 Call Volume by Type',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'llm',
                  query: 'sum:deep_env.llm.calls{service:deep-environment}.as_count()',
                },
                {
                  data_source: 'metrics',
                  name: 'tts',
                  query: 'sum:deep_env.tts.calls{service:deep-environment}.as_count()',
                },
                {
                  data_source: 'metrics',
                  name: 'narrate',
                  query: 'sum:deep_env.narrate.calls{service:deep-environment}.as_count()',
                },
                {
                  data_source: 'metrics',
                  name: 'poster',
                  query: 'sum:deep_env.poster.calls{service:deep-environment}.as_count()',
                },
              ],
              response_format: 'timeseries',
              formulas: [
                { formula: 'llm', alias: 'LLM' },
                { formula: 'tts', alias: 'TTS' },
                { formula: 'narrate', alias: 'Narration' },
                { formula: 'poster', alias: 'Posters' },
              ],
              display_type: 'bars',
              style: { palette: 'cool' },
            },
          ],
        },
      },

      // ── Row 5: Self-Evolution ────────────────────────────────────────────
      {
        definition: {
          title: '🧬 Self-Evolution: Active Adaptations',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'avg:deep_env.evolution.active_adaptations{service:deep-environment}',
                },
              ],
              response_format: 'timeseries',
              formulas: [{ formula: 'query1', alias: 'Active Adaptations' }],
              display_type: 'line',
              style: { palette: 'green', line_type: 'solid', line_width: 'thick' },
            },
          ],
        },
      },
      {
        definition: {
          title: '🧬 Evolution Events Over Time',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'sum:deep_env.evolution.events{service:deep-environment}.as_count()',
                },
              ],
              response_format: 'timeseries',
              formulas: [{ formula: 'query1', alias: 'Evolution Events' }],
              display_type: 'bars',
              style: { palette: 'green' },
            },
          ],
        },
      },

      // ── Row 6: Narration & Posters ───────────────────────────────────────
      {
        definition: {
          title: '📝 Narration Latency',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'avg:deep_env.narrate.latency_ms{service:deep-environment}',
                },
              ],
              response_format: 'timeseries',
              formulas: [{ formula: 'query1', alias: 'Narration Latency (ms)' }],
              display_type: 'line',
              style: { palette: 'orange' },
            },
          ],
        },
      },
      {
        definition: {
          title: '🖼️ Poster Generation Latency',
          type: 'timeseries',
          requests: [
            {
              queries: [
                {
                  data_source: 'metrics',
                  name: 'query1',
                  query: 'avg:deep_env.poster.latency_ms{service:deep-environment}',
                },
              ],
              response_format: 'timeseries',
              formulas: [{ formula: 'query1', alias: 'Poster Latency (ms)' }],
              display_type: 'line',
              style: { palette: 'purple' },
            },
          ],
        },
      },

      // ── Row 7: Logs Stream ───────────────────────────────────────────────
      {
        definition: {
          title: '📋 Live Log Stream',
          type: 'log_stream',
          indexes: [],
          query: 'service:deep-environment',
          columns: ['core_host', 'core_service', 'tag_source'],
          show_date_column: true,
          show_message_column: true,
          message_display: 'expanded-md',
          sort: { column: 'time', order: 'desc' },
        },
      },
    ],
  };

  try {
    const res = await fetch(
      `https://api.${ddSite}/api/v1/dashboard`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'DD-API-KEY': apiKey,
          'DD-APPLICATION-KEY': appKey,
        },
        body: JSON.stringify(dashboard),
      },
    );

    const result = await res.json();

    if (!res.ok) {
      console.error('[DD] Dashboard creation failed:', result);
      return NextResponse.json(
        { error: 'Dashboard creation failed', details: result },
        { status: res.status },
      );
    }

    const dashboardUrl = `https://${ddSite}/dashboard/${result.id}`;
    console.log(`[DD] Dashboard created: ${dashboardUrl}`);

    return NextResponse.json({
      success: true,
      dashboardId: result.id,
      dashboardUrl,
      message: `Dashboard created! Visit: ${dashboardUrl}`,
    });
  } catch (err) {
    console.error('[DD] Dashboard creation error:', err);
    return NextResponse.json(
      { error: `Dashboard creation error: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 },
    );
  }
}
