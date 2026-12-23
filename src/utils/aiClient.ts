import type { ChatMessage, MoveItem } from '../types/game';
import { generateRulesetDescription } from './gameEngine';

export interface AiResponse {
  configured: boolean;
  reply?: string;
  error?: string;
}

/**
 * Sends the question plus the live ruleset to the server-side `/api/chat`
 * endpoint. The AI provider key lives only on the server (AI_API_KEY), never
 * in the frontend bundle.
 */
export async function askAiHelpBot(
  history: ChatMessage[],
  userQuestion: string,
  moves: MoveItem[]
): Promise<AiResponse> {
  const rulesetContext = generateRulesetDescription(moves);

  const conversation = [
    ...history
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content })),
    { role: 'user' as const, content: userQuestion },
  ];

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: conversation, rulesetContext }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // No serverless function is running (e.g. plain `vite dev`).
      return {
        configured: false,
        error: 'The /api/chat endpoint is not available in this environment.',
      };
    }

    const data = (await response.json()) as {
      reply?: string;
      error?: string;
      configured?: boolean;
    };

    if (data.configured === false) {
      return { configured: false, error: data.error };
    }

    if (!response.ok) {
      return {
        configured: true,
        error: data.error || `Server returned status ${response.status}`,
      };
    }

    return { configured: true, reply: data.reply || 'No response received.' };
  } catch {
    return {
      configured: false,
      error: 'Could not reach the /api/chat endpoint.',
    };
  }
}
