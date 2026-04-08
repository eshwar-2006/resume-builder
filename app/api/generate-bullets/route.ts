import { NextResponse } from 'next/server';

const createFallbackBullets = (title: string) => [
  `Managed key responsibilities as a ${title} while keeping the team aligned on deliverables.`,
  `Developed clear processes and tooling to support consistent results for stakeholders.`,
  `Led cross-functional communication to deliver projects on time and with measurable impact.`,
];

const extractText = (data: any): string => {
  if (typeof data.outputText === 'string') return data.outputText;
  if (typeof data.response === 'string') return data.response;
  if (Array.isArray(data.candidates) && typeof data.candidates[0]?.output === 'string') {
    return data.candidates[0].output;
  }
  if (Array.isArray(data.candidates) && typeof data.candidates[0]?.content?.[0]?.text === 'string') {
    return data.candidates[0].content[0].text;
  }
  return '';
};

export async function POST(request: Request) {
  const body = await request.json();
  const title = typeof body.title === 'string' ? body.title.trim() : '';

  if (!title) {
    return NextResponse.json({ error: 'Job title is required.' }, { status: 400 });
  }

  const prompt = `Generate 3 professional, ATS-friendly resume bullet points for the job title \"${title}\". Start each line with a strong action verb and keep the tone concise and recruiter-ready.`;
  const apiKey = process.env.GEMINI_API_KEY;
  const apiUrl = process.env.GEMINI_API_URL || 'https://gemini.googleapis.com/v1/models/gemini-1.0:generate';

  if (!apiKey) {
    return NextResponse.json({ bullets: createFallbackBullets(title), fallback: true });
  }

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        prompt: { text: prompt },
        temperature: 0.2,
        maxOutputTokens: 140,
      }),
    });

    const data = await response.json();
    const rawText = extractText(data);
    const bullets = rawText
      .split(/\r?\n/)
      .map((line) => line.replace(/^[\-\*\u2022]\s*/, '').trim())
      .filter(Boolean);

    if (!bullets.length) {
      throw new Error('Empty response from Gemini');
    }

    return NextResponse.json({ bullets });
  } catch (error) {
    return NextResponse.json({ bullets: createFallbackBullets(title), fallback: true });
  }
}
