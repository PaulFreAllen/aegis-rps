# Aegis RPS — Generalized Non-Transitive Rock-Paper-Scissors

**Live Demo: [https://aegis-rps.vercel.app/](https://aegis-rps.vercel.app/)**

A single-player Rock-Paper-Scissors game that generalizes to any odd number of moves (3, 5, 7, …). Every round is provably fair: the computer commits to its move with an HMAC-SHA256 digest before you choose, and you can verify the commitment afterwards. An AI rules assistant answers questions about the current move set.

## Screenshots

> Screenshots are not available yet. Placeholders:

| Game arena | Settings & relationship map | AI help bot |
| --- | --- | --- |
| _TODO: `docs/screenshots/arena.png`_ | _TODO: `docs/screenshots/settings.png`_ | _TODO: `docs/screenshots/ai-bot.png`_ |

## Features

- **Generalized engine** — any odd number of moves ≥ 3 (default: Rock, Paper, Scissors). For `N` moves and `p = floor(N/2)`, with player index `i` and computer index `j`, let `d = (j - i + N) % N`:
  - `d = 0` → draw
  - `1 ≤ d ≤ p` → player loses
  - `p < d < N` → player wins
- **Unbiased computer move** — chosen with `crypto.getRandomValues()` plus rejection sampling (no `Math.random()`).
- **HMAC fairness** — each round uses a fresh 32-byte secret key. The HMAC-SHA256 of the computer move index is shown before you pick; the key and move are revealed only after you submit. A **Verify** button recomputes the HMAC with the Web Crypto API and compares it to the original commitment.
- **Move settings** — add, delete, rename and drag-and-drop reorder moves (`@dnd-kit`). New moves get names from a thematic pool. Invalid setups (even count, fewer than 3, empty or duplicate names) cannot start a round.
- **Relationship map** — interactive circular diagram of what each move beats and loses to.
- **Gameplay** — result screen, session scoreboard (wins / losses / draws), new rounds and per-round history with verification. All state is client-side and in-memory; there is no login, database or persistent storage.
- **AI help bot** — answers questions such as "What beats Osiris?" or "Does Paper beat Rock?" using the live move list and order.

## Tech Stack

- React 19, TypeScript, Vite
- Tailwind CSS, lucide-react
- `@dnd-kit` for drag-and-drop
- Web Crypto API for randomness and HMAC
- Vercel serverless function (`api/chat.ts`) for the AI bot
- Vitest for tests

## Getting Started

```bash
npm install
npm run dev
```

The game is fully playable with `npm run dev`. The AI bot is not: plain Vite does not serve `/api/chat`, so the bot shows a setup message instead. See below to test it locally.

## Testing & Quality

```bash
npm test          # unit tests (game engine, HMAC, /api/chat)
npm run lint      # ESLint
npm run build     # type-check (tsc -b) + production build
```

## AI Help Bot Configuration

The browser never calls an AI provider and never sees an API key. The chat panel only sends requests to the serverless endpoint `POST /api/chat` ([api/chat.ts](api/chat.ts)), which reads its configuration from **server-side** environment variables. If they are missing, the bot shows a setup message naming the missing variable rather than pretending to work.

| Variable | Required | Description |
| --- | --- | --- |
| `AI_PROVIDER` | Yes | `gemini` or `openai` |
| `AI_API_KEY` | Yes | API key for the selected provider |
| `AI_MODEL` | No | Model override. Defaults: `gemini-3.5-flash-lite` (Gemini), `gpt-4o-mini` (OpenAI) |
| `AI_API_URL` | No | Custom endpoint for OpenAI-compatible APIs (OpenAI provider only) |

> Never prefix these variables with `VITE_`; Vite would embed them in the public browser bundle.

### Gemini (Google AI Studio)

```env
AI_PROVIDER=gemini
AI_API_KEY=your_google_ai_studio_key
```

Create a key at <https://aistudio.google.com/apikey>.

### OpenAI

```env
AI_PROVIDER=openai
AI_API_KEY=your_openai_key
```

### Deploy on Vercel

1. Import the repository into Vercel (`api/chat.ts` is served automatically at `/api/chat`).
2. In **Project Settings → Environment Variables**, set `AI_PROVIDER` and `AI_API_KEY` (and optionally `AI_MODEL`).
3. Redeploy so the new variables take effect.

### Test the AI bot locally

Local AI testing requires the [Vercel CLI](https://vercel.com/docs/cli), because it runs the serverless function alongside the app:

1. Copy `.env.example` to `.env.local` and set `AI_PROVIDER` and `AI_API_KEY`.
2. Run `vercel dev` (instead of `npm run dev`) and open the URL it prints.

`.env.local` is git-ignored; do not commit real keys.
