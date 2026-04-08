import { NextResponse } from 'next/server';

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

const fallbackRewrite = (text: string) => {
  const polished = text
    .replace(/\bI made\b/gi, 'Architected')
    .replace(/\bI built\b/gi, 'Developed')
    .replace(/\bI created\b/gi, 'Designed')
    .replace(/\bI worked on\b/gi, 'Delivered')
    .replace(/\bwebsite\b/gi, 'web application');
  return polished.length > 0 ? polished : text;
};

export async function POST(request: Request) {
  const body = await request.json();
  const text = typeof body.text === 'string' ? body.text.trim() : '';

  if (!text) {
    return NextResponse.json({ error: 'Existing bullet text is required.' }, { status: 400 });
  }

  const prompt = `Rewrite the following resume bullet point to sound more professional and include a measurable result if possible. Keep it concise and ATS-friendly.\n\nText: ${text}`;
  const apiKey = process.env.GEMINI_API_KEY;
  const apiUrl = process.env.GEMINI_API_URL || 'https://gemini.googleapis.com/v1/models/gemini-1.0:generate';

  if (!apiKey) {
    return NextResponse.json({ bullet: fallbackRewrite(text), fallback: true });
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
        maxOutputTokens: 120,
      }),
    });

    const data = await response.json();
    const rawText = extractText(data).trim();
    const polished = rawText.split(/\r?\n/).filter(Boolean)[0] || fallbackRewrite(text);
    return NextResponse.json({ bullet: polished });
  } catch (error) {
    return NextResponse.json({ bullet: fallbackRewrite(text), fallback: true });
  }
}
