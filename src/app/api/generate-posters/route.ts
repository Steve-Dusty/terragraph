import { NextResponse } from 'next/server';
import { logPosterCall } from '@/lib/datadog';

const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY as string;
const MINIMAX_URL = 'https://api.minimax.io/v1/image_generation';

const POSTER_STYLES = [
  'Use a cyan and teal color palette with dark background.',
  'Use a green and emerald color palette with dark background.',
  'Use a purple and violet color palette with dark background.',
  'Use an amber and gold color palette with dark background.',
];

export async function POST(req: Request) {
  const startTime = Date.now();

  if (!MINIMAX_API_KEY) {
    return NextResponse.json({ error: 'MINIMAX_API_KEY not configured' }, { status: 500 });
  }

  const { topic } = await req.json();
  if (!topic || typeof topic !== 'string') {
    return NextResponse.json({ error: 'topic is required' }, { status: 400 });
  }

  // Generate 4 poster images in parallel using MiniMax image-01
  const promises = POSTER_STYLES.map(async (style, i) => {
    const prompt = `Create an educational poster about "${topic}". ${style} The poster should include a bold headline title, one key environmental fact or statistic, and a short call-to-action. Make it visually striking with an infographic style. Poster ${i + 1} of 4 — each should have a unique angle on the topic.`;

    const res = await fetch(MINIMAX_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MINIMAX_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'image-01',
        prompt,
        aspect_ratio: '4:3',
        response_format: 'base64',
        n: 1,
        prompt_optimizer: true,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`MiniMax image generation error (poster ${i}):`, err);
      return null;
    }

    const data = await res.json();
    const images = data?.data?.image_base64;

    if (!images || images.length === 0) {
      console.error(`MiniMax returned no images for poster ${i}`);
      return null;
    }

    return {
      imageData: images[0],
      mimeType: 'image/png',
      text: '',
      index: i,
    };
  });

  const results = await Promise.all(promises);
  const posters = results.filter(Boolean);

  logPosterCall({ topic, model: 'image-01', count: posters.length, latencyMs: Date.now() - startTime, status: 'success' });

  return NextResponse.json({ posters });
}
