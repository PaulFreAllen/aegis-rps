# Aegis RPS — Generalized Non-Transitive Rock-Paper-Scissors

**Live Demo:** [https://aegis-rps.vercel.app/](https://aegis-rps.vercel.app/)

A single-player web implementation of generalized non-transitive Rock-Paper-Scissors supporting any odd number of moves (3, 5, 7, …). Players can customize and reorder moves, inspect circular win/loss relationships, verify each round's client-side HMAC-SHA256 commit-and-reveal digest, and query a rules-aware AI assistant.

## Screenshots

### Game Arena
![Game Arena](docs/screenshots/arena.png)

### Move Settings & Relationship Map
![Move Settings and Relationship Map](docs/screenshots/settings.png)

### AI Rules Assistant
![AI Rules Assistant](docs/screenshots/ai-assistant.png)

## Features

- **Generalized Non-Transitive Engine** — Supports any odd number of moves ≥ 3 (default: `Rock`, `Paper`, `Scissors`). For `N` moves and `p = floor(N / 2)`, given player move index `i` and computer move index `j`, let `d = (j - i + N) % N`:
  - `d = 0` → Draw
  - `1 ≤ d ≤ p` → Player loses
  - `p < d < N` → Player wins
- **Unbiased Computer Move Selection** — Uses `crypto.getRandomValues()` with rejection sampling to eliminate modulo bias (no `Math.random()`).
- **Client-Side HMAC-SHA256 Commit-and-Reveal Verification** — Before the player selects a move, the browser generates a fresh 32-byte random secret key and displays `HMAC-SHA256(secretKey, computerMoveIndex)` via the Web Crypto API. After submission, the computer move and secret key are revealed so the player can recompute and verify the digest independently in the browser. Because gameplay runs entirely client-side with no game server, this demonstrates a client-side commitment-and-reveal verification workflow rather than server-enforced fairness.
- **Customizable Move Settings** — Add (from a built-in thematic name pool), rename, delete, and drag-and-drop reorder moves with `@dnd-kit`. Invalid configurations (fewer than 3 moves, even move counts, empty names, or duplicates) are blocked from starting a round.
- **Interactive Relationship Map** — Circular diagram showing which moves each option beats and loses to under the current ordering.
- **Session Scoreboard & Round History** — Tracks wins, losses, draws, and past rounds with per-round HMAC verification. All game state is client-side and in-memory (no authentication, database, or persistent storage).
- **AI Rules & Strategy Assistant** — Answers matchup and rules questions (e.g., *"What beats Osiris?"* or *"Does Paper beat Rock?"*) using the active move list and dynamically generated matchup table.

## Architecture

- **Frontend (`src/`)** — React + TypeScript SPA built with Vite.
  - [src/utils/gameEngine.ts](src/utils/gameEngine.ts): Move validation, rejection-sampled RNG, modular round evaluation, matchup computation, and ruleset context generation.
  - [src/utils/hmac.ts](src/utils/hmac.ts): Web Crypto API 256-bit key generation, HMAC-SHA256 signing, and digest verification.
  - [src/utils/aiClient.ts](src/utils/aiClient.ts): Sends recent conversation history and the live ruleset description to `POST /api/chat`.
  - `src/components/`: UI modules for the game arena, move settings, circular relationship visualizer, scoreboard, round history, and AI chat panel.
- **Serverless AI Proxy ([api/chat.ts](api/chat.ts))** — Vercel serverless function that reads server-side environment variables and forwards chat requests to Gemini or OpenAI, keeping API keys out of the client bundle.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, `lucide-react`
- **Drag-and-Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`
- **Cryptography & RNG:** Browser Web Crypto API (`crypto.getRandomValues`, `crypto.subtle`)
- **Backend Endpoint:** Vercel Serverless Function ([api/chat.ts](api/chat.ts))
- **Testing & Linting:** Vitest, ESLint

## Getting Started

```bash
npm install
npm run dev
```

The game, move customization, relationship map, and HMAC verification work fully with `npm run dev`. Plain Vite does not serve `/api/chat`, so the AI assistant will display a configuration notice unless run through the Vercel CLI (see [Local AI Testing](#local-ai-testing)).

## Testing & Quality

```bash
npm test          # Run unit tests (game engine, HMAC verification, /api/chat)
npm run lint      # Run ESLint
npm run build     # Run TypeScript build check (tsc -b) and Vite production build
```

## AI Assistant Configuration

The browser never contacts an AI provider directly and never accesses an API key. All requests go to `POST /api/chat` ([api/chat.ts](api/chat.ts)), which reads **server-side** environment variables. If required variables are missing, the UI displays a setup message identifying what needs to be configured.

| Variable | Required | Description |
| --- | --- | --- |
| `AI_PROVIDER` | Yes | `gemini` or `openai` |
| `AI_API_KEY` | Yes | API key for the selected provider |
| `AI_MODEL` | No | Model override. Defaults: `gemini-3.5-flash-lite` (Gemini), `gpt-4o-mini` (OpenAI) |
| `AI_API_URL` | No | Custom endpoint for OpenAI-compatible APIs (`openai` provider only) |

> Do not prefix these variables with `VITE_`—doing so would expose secrets in the public frontend bundle.

### Gemini (Google AI Studio)

```env
AI_PROVIDER=gemini
AI_API_KEY=your_google_ai_studio_key
```

Generate a key at [Google AI Studio](https://aistudio.google.com/apikey).

### OpenAI (Optional Alternative)

```env
AI_PROVIDER=openai
AI_API_KEY=your_openai_key
```

### Deploying on Vercel

1. Import this repository into Vercel (`api/chat.ts` is automatically deployed at `/api/chat`).
2. Under **Project Settings → Environment Variables**, configure `AI_PROVIDER` and `AI_API_KEY` (and optionally `AI_MODEL`).
3. Redeploy so the environment variables take effect.

### Local AI Testing

Running `/api/chat` locally requires the [Vercel CLI](https://vercel.com/docs/cli):

1. Copy [.env.example](.env.example) to `.env.local` and set `AI_PROVIDER` and `AI_API_KEY`.
2. Start the local server with `vercel dev` and open the printed URL.

`.env.local` is ignored by Git; never commit real API keys.
