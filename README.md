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

The app never hardcodes or exposes a private API key in frontend code. If no key is configured, the AI Help Bot displays setup instructions instead of faking responses.

### Option 1: Local Development (`VITE_AI_API_KEY`)
Create `.env.local` in the project root:

```env
VITE_AI_API_KEY=your_gemini_or_openai_api_key
# Optional overrides:
# VITE_AI_API_URL=https://api.openai.com/v1/chat/completions
# VITE_AI_MODEL=gpt-4o-mini
```

### Option 2: Production on Vercel (`/api/chat`)
1. Deploy the project to Vercel (which automatically serves `api/chat.ts` at `/api/chat`).
2. Set `AI_API_KEY` (or `GEMINI_API_KEY` / `OPENAI_API_KEY`) in your Vercel Project Environment Variables.
3. Requests from the AI Help Bot automatically route through `/api/chat` when `VITE_AI_API_KEY` is not set in the client.
