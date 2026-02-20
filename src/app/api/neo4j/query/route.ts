import { NextRequest, NextResponse } from 'next/server';
import { runCypher } from '@/app/lib/neo4j';

const OPENAI_KEY = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
const API_URL = 'https://api.openai.com/v1/chat/completions';

const NEO4J_SCHEMA = `
Node labels and properties:
- (:Location {id, name, city, state, lat, lng, overallSeverity})
- (:Problem {id, name, category, severity, description, trend, confidence, locationId})
- (:Metric {id, name, category})
- (:Threat {id, name, threatLevel})
- (:Agent {id, name})

Relationships:
- (:Location)-[:HAS_PROBLEM]->(:Problem)
- (:Problem)-[:CAUSES]->(:Problem)
- (:Problem)-[:AMPLIFIES]->(:Problem)
- (:Problem)-[:MITIGATES]->(:Problem)
- (:Problem)-[:CORRELATES]->(:Problem)
- (:Location)-[:MONITORS]->(:Metric)
- (:Threat)-[:DETECTED]->(:Location)
- (:Agent)-[:ANALYZES]->(:Location)

Problem categories: pollution, deforestation, runoff, wildfire, litter, erosion, invasive, drought, contamination, other
Severity levels: low, moderate, elevated, high, critical
Trend values: improving, stable, worsening
`;

async function chatCompletion(systemPrompt: string, userMessage: string, maxTokens = 500): Promise<string> {
  if (!OPENAI_KEY) throw new Error('OpenAI API key not configured');

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_KEY}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      max_tokens: maxTokens,
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.choices[0]?.message?.content?.trim() || '';
}

// Validate that the string looks like a read-only Cypher query
function isValidCypher(cypher: string): boolean {
  const trimmed = cypher.trim().toUpperCase();
  if (!trimmed) return false;
  // Must start with a read keyword
  const readStarters = ['MATCH', 'OPTIONAL', 'WITH', 'RETURN', 'CALL', 'UNWIND'];
  if (!readStarters.some((kw) => trimmed.startsWith(kw))) return false;
  // Must not contain write operations
  const writeKeywords = ['CREATE', 'DELETE', 'SET ', 'MERGE', 'REMOVE', 'DROP'];
  if (writeKeywords.some((kw) => trimmed.includes(kw))) return false;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const { query, locationId } = await req.json();

    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Missing query' }, { status: 400 });
    }

    // ── Step 1: Classify + generate Cypher ─────────────────────────────
    const locationContext = locationId
      ? `\nThe user is viewing location with id "${locationId}". Focus queries on problems at this location when relevant.`
      : '';

    const cypherPrompt = `You are a Neo4j Cypher query generator for an environmental monitoring system.

Given the following graph schema:
${NEO4J_SCHEMA}
${locationContext}

The user will send a message. You MUST generate a Cypher query for ANY message that mentions or refers to:
- A node, problem, threat, location, metric, or agent by name (e.g. "go to sewage overflow", "show me algal bloom", "find drought")
- Navigation requests ("go to", "show me", "take me to", "find", "navigate to")
- Environmental topics, data questions, or graph queries
- Questions about connections, causes, severity, trends

ONLY respond with NO_CYPHER for pure greetings with zero environmental content (e.g. "hi", "hello", "thanks", "bye").

When in doubt, generate Cypher. Almost everything is a graph question.

If generating Cypher, respond with ONLY the Cypher query (starting with MATCH). No explanation, no markdown.

Rules for Cypher queries:
- Read-only: use MATCH, not CREATE/DELETE/SET/MERGE
- Return useful node properties (id, name, severity, description, etc.)
- Limit results to 25 rows max
- For name lookups, use CONTAINS (case-insensitive): WHERE toLower(p.name) CONTAINS toLower($term)
- If the question is about a specific location, filter by locationId or location name
- For "most critical" or "worst" queries, ORDER BY severity and filter for 'critical' or 'high'
- Use OPTIONAL MATCH for relationships that might not exist
- Always RETURN something meaningful
- Relationship directions matter: (:Location)-[:HAS_PROBLEM]->(:Problem), not the reverse`;

    const cypherRaw = await chatCompletion(cypherPrompt, query, 300);
    const cypher = cypherRaw
      .replace(/```cypher\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    // ── Not a graph question — answer directly ─────────────────────────
    if (cypher === 'NO_CYPHER' || !isValidCypher(cypher)) {
      const directPrompt = `You are an environmental monitoring AI assistant for TerraGraph.
You monitor environmental threats across locations using knowledge graphs.
${locationContext}

The user sent a message that doesn't require graph data. Respond helpfully and briefly.
Remind them they can ask about environmental problems, threats, locations, or causal chains.

Respond in this exact JSON format:
{"nodeId": null, "answer": "Your brief response here"}`;

      const directRaw = await chatCompletion(directPrompt, query, 200);
      const directJson = directRaw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(directJson);

      return NextResponse.json({
        answer: parsed.answer || 'Try asking about environmental problems or threats.',
        nodeId: null,
        cypher: null,
        results: [],
      });
    }

    // ── Step 2: Execute Cypher against Neo4j ───────────────────────────
    let results: Record<string, unknown>[];
    try {
      results = await runCypher(cypher);
    } catch (cypherError) {
      const msg = cypherError instanceof Error ? cypherError.message : 'Unknown Cypher error';
      return NextResponse.json(
        {
          answer: `Cypher execution failed: ${msg}`,
          nodeId: null,
          cypher,
          results: [],
          error: msg,
        },
        { status: 422 },
      );
    }

    // ── Step 3: Interpret results in natural language ───────────────────
    const resultStr = JSON.stringify(results, null, 2);

    const interpretPrompt = `You are an environmental monitoring AI assistant for TerraGraph.
You were asked: "${query}"

A Cypher query was run against the knowledge graph and returned these results:
${resultStr}

Based on these results:
1. Give a concise, helpful answer (2-3 sentences max).
2. If there's a single most relevant node, include its ID (the "id" or "p.id" field from results).

Respond in this exact JSON format:
{"nodeId": "the-node-id-or-null", "answer": "Your brief answer here"}`;

    const interpretRaw = await chatCompletion(interpretPrompt, 'Interpret these results.', 300);
    const interpretJson = interpretRaw
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    const parsed = JSON.parse(interpretJson);

    return NextResponse.json({
      answer: parsed.answer || 'No answer generated.',
      nodeId: parsed.nodeId || null,
      cypher,
      results,
    });
  } catch (error) {
    console.error('Neo4j query error:', error);
    return NextResponse.json(
      {
        answer: `Query error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        nodeId: null,
        cypher: null,
        results: [],
      },
      { status: 500 },
    );
  }
}
