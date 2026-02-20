import { NextResponse } from 'next/server';
import { runCypher } from '@/app/lib/neo4j';
import { locationSummaries, buildLocationGraph } from '@/app/data/locationGraphs';
import { buildInitialGraph } from '@/app/data/graphData';

export async function POST() {
  try {
    // ── Seed locations ────────────────────────────────────────────────
    for (const loc of locationSummaries) {
      await runCypher(
        `MERGE (l:Location {id: $id})
         SET l.name = $name,
             l.city = $city,
             l.state = $state,
             l.lat = $lat,
             l.lng = $lng,
             l.overallSeverity = $overallSeverity`,
        {
          id: loc.id,
          name: loc.name,
          city: loc.city,
          state: loc.state,
          lat: loc.coordinates[1],
          lng: loc.coordinates[0],
          overallSeverity: loc.overallSeverity,
        },
      );
    }

    // ── Seed per-location problems + links ────────────────────────────
    for (const loc of locationSummaries) {
      const graph = buildLocationGraph(loc.id);

      for (const prob of graph.problems) {
        await runCypher(
          `MERGE (p:Problem {id: $id})
           SET p.name = $name,
               p.category = $category,
               p.severity = $severity,
               p.description = $description,
               p.trend = $trend,
               p.confidence = $confidence,
               p.locationId = $locationId`,
          {
            id: prob.id,
            name: prob.name,
            category: prob.category,
            severity: prob.severity,
            description: prob.description,
            trend: prob.trend,
            confidence: prob.confidence,
            locationId: loc.id,
          },
        );

        // Link problem to location
        await runCypher(
          `MATCH (l:Location {id: $locId}), (p:Problem {id: $probId})
           MERGE (l)-[:HAS_PROBLEM]->(p)`,
          { locId: loc.id, probId: prob.id },
        );
      }

      // Problem-to-problem links
      for (const link of graph.links) {
        const relType = link.type.toUpperCase(); // CAUSES, AMPLIFIES, MITIGATES, CORRELATES
        await runCypher(
          `MATCH (a:Problem {id: $source}), (b:Problem {id: $target})
           MERGE (a)-[r:${relType}]->(b)
           SET r.label = $label, r.strength = $strength`,
          {
            source: link.source,
            target: link.target,
            label: link.label,
            strength: link.strength,
          },
        );
      }
    }

    // ── Seed global graph nodes ───────────────────────────────────────
    const globalGraph = buildInitialGraph();

    for (const node of globalGraph.nodes) {
      if (node.category === 'metric') {
        await runCypher(
          `MERGE (m:Metric {id: $id})
           SET m.name = $name, m.category = $category`,
          { id: node.id, name: node.name, category: node.metadata?.category || node.category },
        );
      } else if (node.category === 'threat') {
        await runCypher(
          `MERGE (t:Threat {id: $id})
           SET t.name = $name, t.threatLevel = $threatLevel`,
          { id: node.id, name: node.name, threatLevel: node.threatLevel || 'unknown' },
        );
      } else if (node.category === 'agent') {
        await runCypher(
          `MERGE (a:Agent {id: $id})
           SET a.name = $name`,
          { id: node.id, name: node.name },
        );
      }
    }

    // ── Seed global graph links ───────────────────────────────────────
    for (const link of globalGraph.links) {
      const src = typeof link.source === 'string' ? link.source : (link.source as any).id;
      const tgt = typeof link.target === 'string' ? link.target : (link.target as any).id;
      const label = (link.label || 'linked').toUpperCase().replace(/\s+/g, '_');

      // Use generic approach — match any node by id
      await runCypher(
        `MATCH (a {id: $source}), (b {id: $target})
         MERGE (a)-[r:${label}]->(b)`,
        { source: src, target: tgt },
      );
    }

    return NextResponse.json({ success: true, message: 'Neo4j seeded successfully' });
  } catch (error) {
    console.error('Neo4j seed error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
