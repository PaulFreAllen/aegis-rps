# Aegis RPS — Generalized Non-Transitive Rock-Paper-Scissors

A single-player React + TypeScript + Vite web application implementing generalized non-transitive Rock-Paper-Scissors with provably fair HMAC-SHA256 commitments, drag-and-drop move configuration, and a dynamic AI Rules Assistant.

## Features

- **Generalized Non-Transitive Engine**: Supports any odd number of moves $\ge 3$ (default: `Rock`, `Paper`, `Scissors`).
  - For $N$ moves and $p = \lfloor N/2 \rfloor$, player index $i$ vs computer index $j$ uses $d = (j - i + N) \bmod N$:
    - $d = 0$: Draw
    - $1 \le d \le p$: Player loses
    - $p < d < N$: Player wins
  - Uniform computer move selection using `crypto.getRandomValues()` with rejection sampling.
- **HMAC-SHA256 Fairness**:
  - Generates a 32-byte random secret key per round using `crypto.getRandomValues()`.
  - Commits to the computer's move index before the player chooses using the browser Web Crypto API (`HMAC-SHA256`).
  - Reveals the computer move, secret key, and an independent **Verify HMAC** button after submission.
- **Move Settings & Relationship Map**:
  - Add (with automatic thematic names), delete, rename, and drag-and-drop reorder moves via `@dnd-kit`.
  - Validates odd move counts $\ge 3$, non-empty names, and uniqueness; blocks invalid configurations from starting a round.
  - Interactive circular SVG relationship map.
- **AI Help Bot**:
  - Dynamically injects the active move list and complete win/loss table into the assistant prompt.
  - Supports both local `VITE_AI_API_KEY` and a secure Vercel serverless endpoint (`/api/chat`).

## Development

```bash
npm install
npm run dev
```

Run tests, lint, and production build:

```bash
npm test
npm run lint
npm run build
```

## AI Help Bot Setup

The browser never sees an AI key. The chat panel posts to the serverless endpoint `/api/chat` (`api/chat.ts`), which reads server-side env vars. If they are missing, the bot shows a setup message with the exact missing variable.

| Variable | Description |
| --- | --- |
| `AI_PROVIDER` | `gemini` or `openai` (required) |
| `AI_API_KEY` | Provider API key, e.g. a Google AI Studio key (required) |
| `AI_MODEL` | Optional. Defaults: `gemini-3.5-flash-lite` / `gpt-4o-mini` |
| `AI_API_URL` | Optional, OpenAI-compatible endpoints only |

**Vercel:** set `AI_PROVIDER=gemini` and `AI_API_KEY=<your key>` in Project Settings -> Environment Variables, then redeploy.

**Local:** copy `.env.example` to `.env.local` and run `vercel dev` (plain `vite dev` does not serve `/api/chat`). Never use a `VITE_` prefix for the key.
