# TerraGraph

Environmental intelligence platform with 3D knowledge graphs, real-time field reporting, and AI-powered analysis.

## Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **3D Viz**: react-force-graph-3d, Three.js, Mapbox GL
- **AI/LLM**: MiniMax M2.1 on Amazon Bedrock (text), MiniMax image-01 (posters), MiniMax speech-2.8-hd (TTS), GPT-4o-mini (narration)
- **Database**: Neo4j (knowledge graphs)
- **Immersive**: Odyssey.ml (world model visualizations)
- **Observability**: Datadog (logs, metrics, in-memory health buffer)
- **Field Reports**: Slack integration via Composio

## Setup

```bash
npm install
cp .env.example .env  # fill in API keys
npm run dev
```

## Env Vars

| Variable | Purpose |
|---|---|
| `BEDROCK_API_KEY` | AWS Bedrock (MiniMax text) |
| `AWS_REGION` | Bedrock region (default: `us-east-2`) |
| `BEDROCK_MODEL_ID` | Model ID (default: `us.minimax.minimax-text-01`) |
| `MINIMAX_API_KEY` | MiniMax (image gen + TTS) |
| `OPENAI_API_KEY` | OpenAI (narration) |
| `NEO4J_URI` / `NEO4J_USERNAME` / `NEO4J_PASSWORD` | Neo4j cloud |
| `NEXT_PUBLIC_MAPBOX_API_KEY` | Mapbox |
| `NEXT_PUBLIC_ODYSSEY_API_KEY` | Odyssey.ml |
| `DD_API_KEY` / `DD_SITE` | Datadog (optional) |

## API Routes

| Route | Method | What |
|---|---|---|
| `/api/ai` | POST | Bedrock/MiniMax LLM proxy (Converse API + InvokeModel fallback) |
| `/api/tts` | POST | MiniMax text-to-speech |
| `/api/generate-posters` | POST | MiniMax image generation (4 posters) |
| `/api/narrate` | POST | GPT-4o-mini narration for Odyssey |
| `/api/neo4j/query` | POST | Natural language to Cypher queries |
| `/api/neo4j/seed` | POST | Seed Neo4j with location data |
| `/api/generate-pdf` | POST | PDF report generation |
| `/api/slack-uploads` | GET | Fetch Slack field report metadata |
| `/api/observability` | GET | System health + Datadog metrics |
