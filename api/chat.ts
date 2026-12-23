import type { IncomingMessage, ServerResponse } from 'http';

interface ChatPayload {
  messages?: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  rulesetContext?: string;
}

function readJsonBody(req: IncomingMessage): Promise<ChatPayload> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? (JSON.parse(body) as ChatPayload) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiKey =
    process.env.AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.OPENAI_API_KEY;

  if (!apiKey) {
    sendJson(res, 501, {
      error: 'AI API key is not configured on the server.',
      configured: false,
    });
    return;
  }

  try {
    const payload = await readJsonBody(req);
    const messages = payload.messages ?? [];
    const rulesetContext = payload.rulesetContext ?? '';

    const systemPrompt = [
      'You are the Rules & Strategy Assistant for a Generalized Non-Transitive Rock-Paper-Scissors game.',
      'Answer user questions accurately, concisely, and strictly based on the active move list and circular ruleset below.',
      'If asked "What beats X?" or "Does X beat Y?", check the exact Matchup Table and explain clearly.',
      '',
      rulesetContext,
    ].join('\n');

    const isGemini =
      Boolean(process.env.GEMINI_API_KEY) || apiKey.startsWith('AIza');

    if (isGemini && !process.env.AI_API_URL) {
      const model = process.env.AI_MODEL || 'gemini-2.5-flash';
      const geminiContents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: geminiContents,
            generationConfig: { temperature: 0.2, maxOutputTokens: 512 },
          }),
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        sendJson(res, response.status, {
          error: `Upstream AI provider error: ${errText}`,
        });
        return;
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const reply =
        data.candidates?.[0]?.content?.parts?.[0]?.text ??
        'No response generated.';
      sendJson(res, 200, { reply });
      return;
    }

    const apiUrl =
      process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions';
    const model = process.env.AI_MODEL || 'gpt-4o-mini';

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 512,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.filter((m) => m.role !== 'system'),
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      sendJson(res, response.status, {
        error: `Upstream AI provider error: ${errText}`,
      });
      return;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply =
      data.choices?.[0]?.message?.content ?? 'No response generated.';
    sendJson(res, 200, { reply });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Unexpected server error',
    });
  }
}
