import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'http';
import handler from './chat';

function run(body: unknown, method = 'POST') {
  const req = { method, body } as unknown as IncomingMessage;
  const res = {
    statusCode: 0,
    headers: {} as Record<string, string>,
    payload: '',
    setHeader(k: string, v: string) {
      this.headers[k] = v;
    },
    end(p: string) {
      this.payload = p;
    },
  };
  return handler(req, res as unknown as ServerResponse).then(() => ({
    status: res.statusCode,
    json: JSON.parse(res.payload) as Record<string, string>,
  }));
}

const body = {
  messages: [{ role: 'user', content: 'What beats Rock?' }],
  rulesetContext: 'ctx',
};

describe('api/chat', () => {
  beforeEach(() => {
    vi.stubEnv('AI_PROVIDER', '');
    vi.stubEnv('AI_API_KEY', '');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('errors when provider is missing', async () => {
    const r = await run(body);
    expect(r.status).toBe(501);
    expect(r.json.error).toContain('AI_PROVIDER');
  });

  it('errors on unsupported provider', async () => {
    vi.stubEnv('AI_PROVIDER', 'foo');
    const r = await run(body);
    expect(r.json.error).toContain('Unsupported');
  });

  it('errors when key is missing', async () => {
    vi.stubEnv('AI_PROVIDER', 'gemini');
    const r = await run(body);
    expect(r.status).toBe(501);
    expect(r.json.error).toContain('AI_API_KEY');
  });

  it('calls Gemini with header auth and returns reply', async () => {
    vi.stubEnv('AI_PROVIDER', 'gemini');
    vi.stubEnv('AI_API_KEY', 'secret');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'Paper beats Rock.' }] } }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const r = await run(body);
    expect(r.status).toBe(200);
    expect(r.json.reply).toBe('Paper beats Rock.');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('generativelanguage.googleapis.com');
    expect(url).not.toContain('secret');
    expect(init.headers['x-goog-api-key']).toBe('secret');
  });

  it('surfaces Gemini errors', async () => {
    vi.stubEnv('AI_PROVIDER', 'gemini');
    vi.stubEnv('AI_API_KEY', 'bad');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        text: async () => JSON.stringify({ error: { message: 'API key not valid' } }),
      })
    );
    const r = await run(body);
    expect(r.status).toBe(400);
    expect(r.json.error).toContain('API key not valid');
  });

  it('keeps OpenAI support', async () => {
    vi.stubEnv('AI_PROVIDER', 'openai');
    vi.stubEnv('AI_API_KEY', 'k');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'hi' } }] }),
      })
    );
    const r = await run(body);
    expect(r.json.reply).toBe('hi');
  });
});
