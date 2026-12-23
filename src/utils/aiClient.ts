import type { ChatMessage, MoveItem } from '../types/game';
import { generateRulesetDescription } from './gameEngine';

export interface AiResponse {
  configured: boolean;
  reply?: string;
  error?: string;
}

export function isClientAiKeyConfigured(): boolean {
  const key = import.meta.env.VITE_AI_API_KEY;
  return typeof key === 'string' && key.trim().length > 0;
}

export function buildSystemPrompt(moves: MoveItem[]): string {
  const ruleset = generateRulesetDescription(moves);
  return [
    'You are the Rules & Strategy Assistant for a Generalized Non-Transitive Rock-Paper-Scissors game.',
    'Answer user questions accurately, concisely, and strictly based on the active move list and circular ruleset below.',
    'When asked "What beats X?" or "Does X beat Y?", reference the exact matchup table and explain the circular order.',
    '',
    ruleset,
  ].join('\n');
}

export async function askAiHelpBot(
  history: ChatMessage[],
  userQuestion: string,
  moves: MoveItem[]
): Promise<AiResponse> {
  const rulesetContext = generateRulesetDescription(moves);
  const systemPrompt = buildSystemPrompt(moves);

  const conversation = [
    ...history
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content })),
    { role: 'user' as const, content: userQuestion },
  ];

  const clientApiKey = import.meta.env.VITE_AI_API_KEY as string | undefined;

  if (clientApiKey && clientApiKey.trim().length > 0) {
    const trimmedKey = clientApiKey.trim();
    const customUrl = import.meta.env.VITE_AI_API_URL as string | undefined;
    const customModel = import.meta.env.VITE_AI_MODEL as string | undefined;

    const isGemini = !customUrl && trimmedKey.startsWith('AIza');

    try {
      if (isGemini) {
        const model = customModel || 'gemini-2.5-flash';
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(trimmedKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: conversation.map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
              })),
              generationConfig: { temperature: 0.2, maxOutputTokens: 512 },
            }),
          }
        );

        if (!response.ok) {
          const errText = await response.text();
          return {
            configured: true,
            error: `AI provider returned ${response.status}: ${errText.slice(0, 200)}`,
          };
        }

        const data = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
        return {
          configured: true,
          reply: reply || 'No response received from AI provider.',
        };
      }

      const apiUrl =
        customUrl || 'https://api.openai.com/v1/chat/completions';
      const model = customModel || 'gpt-4o-mini';

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${trimmedKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 512,
          messages: [{ role: 'system', content: systemPrompt }, ...conversation],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        return {
          configured: true,
          error: `AI provider returned ${response.status}: ${errText.slice(0, 200)}`,
        };
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const reply = data.choices?.[0]?.message?.content;
      return {
        configured: true,
        reply: reply || 'No response received from AI provider.',
      };
    } catch (err) {
      return {
        configured: true,
        error:
          err instanceof Error
            ? err.message
            : 'Network error contacting AI provider.',
      };
    }
  }

  // Fallback to Vercel serverless endpoint (/api/chat) if available
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: conversation,
        rulesetContext,
      }),
    });

    if (response.status === 404 || response.status === 501) {
      return { configured: false };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { configured: false };
    }

    const data = (await response.json()) as {
      reply?: string;
      error?: string;
      configured?: boolean;
    };

    if (data.configured === false) {
      return { configured: false };
    }

    if (!response.ok) {
      return {
        configured: true,
        error: data.error || `Server returned status ${response.status}`,
      };
    }

    return {
      configured: true,
      reply: data.reply || 'No response received.',
    };
  } catch {
    return { configured: false };
  }
}
