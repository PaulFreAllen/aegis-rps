import type { IncomingMessage, ServerResponse } from 'http';

type Role = 'user' | 'assistant' | 'system';

interface ChatPayload {
  messages?: Array<{ role: Role; content: string }>;
  rulesetContext?: string;
}

type Provider = 'gemini' | 'openai';

const SUPPORTED_PROVIDERS: Provider[] = ['gemini', 'openai'];

function readJsonBody(req: IncomingMessage): Promise<ChatPayload> {
  // Vercel pre-parses JSON bodies into req.body and consumes the stream.
  const preParsed = (req as IncomingMessage & { body?: unknown }).body;
  if (preParsed !== undefined && preParsed !== null) {
    if (typeof preParsed === 'string') {
      return Promise.resolve(preParsed ? (JSON.parse(preParsed) as ChatPayload) : {});
    }
    return Promise.resolve(preParsed as ChatPayload);
  }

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

function buildSystemPrompt(rulesetContext: string): string {
  return [
    'You are the Rules & Strategy Assistant for a Generalized Non-Transitive Rock-Paper-Scissors game.',
    'Answer user questions accurately, concisely, and strictly based on the active move list and circular ruleset below.',
    'If asked "What beats X?" or "Does X beat Y?", check the exact Matchup Table and explain clearly.',
    '',
    rulesetContext,
  ].join('\n');
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  messages: Array<{ role: Role; content: string }>
): Promise<{ status: number; reply?: string; error?: string }> {
  const model = process.env.AI_MODEL || 'gemini-3.5-flash-lite';

  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Header auth keeps the key out of URLs and logs.
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    let detail = errText.slice(0, 300);
    try {
      const parsed = JSON.parse(errText) as { error?: { message?: string } };
      if (parsed.error?.message) detail = parsed.error.message;
    } catch {
      // keep raw text
    }
    return { status: response.status, error: `Gemini API error (${response.status}): ${detail}` };
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      finishReason?: string;
    }>;
    promptFeedback?: { blockReason?: string };
  };

  if (data.promptFeedback?.blockReason) {
    return {
      status: 422,
      error: `Gemini blocked the request: ${data.promptFeedback.blockReason}`,
    };
  }

  const reply = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  return { status: 200, reply: reply || 'No response generated.' };
}

async function callOpenAi(
  apiKey: string,
  systemPrompt: string,
  messages: Array<{ role: Role; content: string }>
): Promise<{ status: number; reply?: string; error?: string }> {
  const apiUrl = process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions';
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
    return {
      status: response.status,
      error: `OpenAI API error (${response.status}): ${errText.slice(0, 300)}`,
    };
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return {
    status: 200,
    reply: data.choices?.[0]?.message?.content ?? 'No response generated.',
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const providerRaw = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (!providerRaw) {
    sendJson(res, 501, {
      configured: false,
      error: `AI_PROVIDER is not set on the server. Set AI_PROVIDER to one of: ${SUPPORTED_PROVIDERS.join(', ')}.`,
    });
    return;
  }

  if (!SUPPORTED_PROVIDERS.includes(providerRaw as Provider)) {
    sendJson(res, 501, {
      configured: false,
      error: `Unsupported AI_PROVIDER "${providerRaw}". Supported values: ${SUPPORTED_PROVIDERS.join(', ')}.`,
    });
    return;
  }
  const provider = providerRaw as Provider;

  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 501, {
      configured: false,
      error: `AI_API_KEY is not set on the server (required for AI_PROVIDER=${provider}).`,
    });
    return;
  }

  let payload: ChatPayload;
  try {
    payload = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const messages = (payload.messages ?? []).filter(
    (m) => m && typeof m.content === 'string' && m.content.trim().length > 0
  );
  if (!messages.some((m) => m.role === 'user')) {
    sendJson(res, 400, { error: 'At least one user message is required.' });
    return;
  }

  const systemPrompt = buildSystemPrompt(payload.rulesetContext ?? '');

  try {
    const result =
      provider === 'gemini'
        ? await callGemini(apiKey, systemPrompt, messages)
        : await callOpenAi(apiKey, systemPrompt, messages);

    if (result.error) {
      sendJson(res, result.status, { error: result.error });
      return;
    }
    sendJson(res, 200, { reply: result.reply });
  } catch (err) {
    sendJson(res, 502, {
      error: `Could not reach ${provider} provider: ${
        err instanceof Error ? err.message : 'unknown error'
      }`,
    });
  }
}
