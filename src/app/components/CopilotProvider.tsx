'use client';

import { useEffect, useState, useCallback } from 'react';
import { useCopilotReadable, useCopilotAction } from '@copilotkit/react-core';
import { CopilotPopup } from '@copilotkit/react-ui';
import { serializeAllLocationGraphs, fetchSlackUploadsContext, generateGlobalPDF } from '../data/globalAI';
import { locationSummaries } from '../data/locationGraphs';
import type { PinReport } from '../data/locations';
import { FileText, Loader2, Download, CheckCircle } from 'lucide-react';

interface CopilotProviderProps {
  allPins: PinReport[];
  selectedLocationId: string | null;
  onNavigateToLocation: (locationId: string) => void;
  onSelectPin: (pinId: string) => void;
}

export default function CopilotProvider({
  allPins,
  selectedLocationId,
  onNavigateToLocation,
  onSelectPin,
}: CopilotProviderProps) {
  const [slackContext, setSlackContext] = useState('');

  // Fetch Slack context on mount and periodically
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const ctx = await fetchSlackUploadsContext();
      if (!cancelled) setSlackContext(ctx);
    }
    load();
    const interval = setInterval(load, 30000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  // Provide location pin data to the AI
  useCopilotReadable({
    description: "All environmental monitoring pins/reports across locations. Each pin has coordinates, city, severity, category, summary, and analysis details.",
    value: allPins.map(p => ({
      id: p.id,
      city: p.city,
      neighborhood: p.neighborhood,
      coordinates: p.coordinates,
      title: p.title,
      summary: p.summary,
      category: p.category,
      severity: p.severity,
      confidence: p.confidence,
      impactStatement: p.impactStatement,
      source: p.source || 'static',
    })),
  });

  // Provide knowledge graphs context
  useCopilotReadable({
    description: "Serialized knowledge graphs for all monitoring locations, including problems, severity levels, and relationships.",
    value: serializeAllLocationGraphs(),
  });

  // Provide live Slack uploads context
  useCopilotReadable({
    description: "Live field reports uploaded via Slack by field agents, with AI classifications.",
    value: slackContext,
  });

  // Provide available location IDs
  useCopilotReadable({
    description: "Available location IDs and names for navigation and PDF generation.",
    value: locationSummaries.map(l => ({ id: l.id, name: l.name, city: l.city, state: l.state })),
  });

  // Action: Generate PDF report
  useCopilotAction({
    name: "generate_pdf_report",
    description: "Generate a PDF report for a specific monitoring location. Use when the user asks for a report, PDF, document, export, or downloadable summary.",
    parameters: [
      {
        name: "location_id",
        type: "string",
        description: `The location ID. Valid values: ${locationSummaries.map(l => l.id).join(', ')}`,
        required: true,
      },
      {
        name: "report_type",
        type: "string",
        description: 'Type of report: "location-report" for general reports, "knowledge-graph" for graph structure reports.',
        required: true,
      },
    ],
    render: ({ status, args }) => {
      const location = locationSummaries.find(l => l.id === args.location_id);
      const locationName = location?.name || args.location_id || '...';

      if (status === 'inProgress') {
        return (
          <div style={{
            padding: '12px 16px',
            borderRadius: 8,
            background: 'linear-gradient(135deg, rgba(15,245,196,0.06), rgba(6,182,212,0.03))',
            border: '1px solid rgba(15,245,196,0.18)',
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Loader2 size={16} color="#0ff5c4" style={{ animation: 'spin 1s linear infinite' }} />
              <div>
                <div style={{ fontSize: 10, color: '#0ff5c4', letterSpacing: 2, fontWeight: 600 }}>GENERATING PDF</div>
                <div style={{ fontSize: 9, color: '#555870', letterSpacing: 1, marginTop: 2 }}>{locationName}</div>
              </div>
            </div>
            <div style={{ height: 3, borderRadius: 2, background: 'rgba(15,245,196,0.08)', overflow: 'hidden' }}>
              <div style={{
                height: '100%', width: '60%', borderRadius: 2,
                background: 'linear-gradient(90deg, #0ff5c4, #06b6d4)',
                animation: 'pulse 1.5s ease-in-out infinite',
              }} />
            </div>
          </div>
        );
      }

      return (
        <div style={{
          padding: '12px 16px',
          borderRadius: 8,
          background: 'linear-gradient(135deg, rgba(15,245,196,0.07), rgba(6,182,212,0.04))',
          border: '1px solid rgba(15,245,196,0.22)',
          fontFamily: "'JetBrains Mono', monospace",
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <CheckCircle size={14} color="#0ff5c4" />
            <span style={{ fontSize: 10, color: '#0ff5c4', letterSpacing: 2, fontWeight: 600 }}>PDF READY</span>
          </div>
          <div style={{ fontSize: 9, color: '#555870', letterSpacing: 1 }}>
            {locationName} — {(args.report_type || 'location-report').replace('-', ' ')}
          </div>
        </div>
      );
    },
    handler: async ({ location_id, report_type }) => {
      const type = (report_type === 'knowledge-graph' ? 'knowledge-graph' : 'location-report') as 'location-report' | 'knowledge-graph';
      const location = locationSummaries.find(l => l.id === location_id);

      try {
        const pdfBlob = await generateGlobalPDF(location_id, type);
        const pdfUrl = URL.createObjectURL(pdfBlob);
        const filename = `${type}-${location_id}-${Date.now()}.pdf`;

        // Trigger download
        const a = document.createElement('a');
        a.href = pdfUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        return `PDF report generated and downloaded: ${filename} for ${location?.name || location_id}`;
      } catch (e) {
        return `Error generating PDF: ${e instanceof Error ? e.message : 'Unknown error'}`;
      }
    },
  });

  // Action: Navigate to location
  useCopilotAction({
    name: "navigate_to_location",
    description: "Navigate the map to a specific monitoring location or select a pin. Use when the user asks to go to, show, or navigate to a location.",
    parameters: [
      {
        name: "location_id",
        type: "string",
        description: `The location ID to navigate to. Valid values: ${locationSummaries.map(l => `${l.id} (${l.name})`).join(', ')}`,
        required: true,
      },
    ],
    handler: async ({ location_id }) => {
      const location = locationSummaries.find(l => l.id === location_id);
      if (location) {
        onNavigateToLocation(location_id);
        return `Navigated to ${location.name} (${location.city}, ${location.state})`;
      }

      // Try matching by pin
      const pin = allPins.find(p =>
        p.id === location_id ||
        p.city.toLowerCase().includes(location_id.toLowerCase()) ||
        p.neighborhood.toLowerCase().includes(location_id.toLowerCase())
      );
      if (pin) {
        onSelectPin(pin.id);
        return `Selected pin: ${pin.title} at ${pin.city}`;
      }

      return `Location "${location_id}" not found. Available locations: ${locationSummaries.map(l => `${l.name} (${l.id})`).join(', ')}`;
    },
  });

  // Action: Query Neo4j knowledge graph
  useCopilotAction({
    name: "query_neo4j",
    description: "Query the Neo4j knowledge graph database for environmental data relationships. Use for deep graph queries about relationships between problems, causes, and indicators.",
    parameters: [
      {
        name: "query",
        type: "string",
        description: "A natural language query about environmental data relationships",
        required: true,
      },
    ],
    handler: async ({ query }) => {
      try {
        const res = await fetch('/api/neo4j/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query }),
        });
        if (!res.ok) {
          return `Neo4j query error: ${res.status}`;
        }
        const data = await res.json();
        return JSON.stringify(data, null, 2);
      } catch (e) {
        return `Neo4j query failed: ${e instanceof Error ? e.message : 'Unknown error'}`;
      }
    },
  });

  // Action: Deep environmental analysis via Bedrock
  useCopilotAction({
    name: "analyze_environment",
    description: "Run a deep environmental analysis using the Bedrock AI model with full knowledge graph context. Use for complex cross-location analysis, pattern detection, or detailed environmental questions.",
    parameters: [
      {
        name: "question",
        type: "string",
        description: "The environmental analysis question",
        required: true,
      },
    ],
    handler: async ({ question }) => {
      try {
        const graphContext = serializeAllLocationGraphs();
        const slackCtx = await fetchSlackUploadsContext();

        const res = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemPrompt: `You are an advanced environmental monitoring AI for TerraGraph.\n\n${graphContext}\n${slackCtx}\n\nProvide detailed, technical analysis.`,
            userMessage: question,
            maxTokens: 2000,
            temperature: 0.7,
            action: 'global-query',
          }),
        });

        if (!res.ok) return `Analysis error: ${res.status}`;
        const data = await res.json();
        return data.content?.trim() || 'No analysis available.';
      } catch (e) {
        return `Analysis failed: ${e instanceof Error ? e.message : 'Unknown error'}`;
      }
    },
  });

  return (
    <CopilotPopup
      labels={{
        title: "TERRAGRAPH AI",
        initial: "I'm your TerraGraph AI assistant. I have real-time access to all knowledge graphs, field reports, and environmental data across all monitoring locations.\n\nAsk me anything — environmental threats, cross-location patterns, severity analysis — or request a PDF report.",
      }}
      instructions="You are TerraGraph AI, an advanced environmental monitoring assistant. You have access to real-time knowledge graphs across all monitoring locations, live Slack field reports, and environmental analysis tools. Be concise, technical, and reference specific locations and data points. When users ask about locations, use the readable context. When they want reports, use generate_pdf_report. When they want to navigate, use navigate_to_location. For deep graph queries, use query_neo4j. For complex analysis, use analyze_environment."
      className="terragraph-copilot"
    />
  );
}
