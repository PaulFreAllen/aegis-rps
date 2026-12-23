import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Swords,
  XCircle,
} from 'lucide-react';
import type {
  MoveItem,
  MovesValidationResult,
  RoundResult,
  VerificationResult,
} from '../types/game';
import { verifyHmacSha256 } from '../utils/hmac';

interface GameArenaProps {
  moves: MoveItem[];
  validation: MovesValidationResult;
  roundNumber: number;
  commitmentDigest: string | null;
  isPreparingRound: boolean;
  lastResult: RoundResult | null;
  onSelectMove: (moveIndex: number) => void;
  onNewRound: () => void;
  onOpenSettings?: () => void;
}

export function GameArena({
  moves,
  validation,
  roundNumber,
  commitmentDigest,
  isPreparingRound,
  lastResult,
  onSelectMove,
  onNewRound,
  onOpenSettings,
}: GameArenaProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [verification, setVerification] = useState<VerificationResult | null>(
    null
  );
  const [isVerifying, setIsVerifying] = useState(false);

  // Reset verification when round changes
  const activeRoundId = lastResult?.roundId ?? null;
  const [verifiedRoundId, setVerifiedRoundId] = useState<string | null>(null);
  const displayedVerification =
    verifiedRoundId === activeRoundId ? verification : null;

  async function handleCopy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  async function handleVerify() {
    if (!lastResult) return;
    setIsVerifying(true);
    const result = await verifyHmacSha256(
      lastResult.secretKeyHex,
      String(lastResult.computerMoveIndex),
      lastResult.hmacDigest
    );
    setVerification(result);
    setVerifiedRoundId(lastResult.roundId);
    setIsVerifying(false);
  }

  // Result Screen
  if (lastResult) {
    const outcomeStyles = {
      win: {
        border: 'border-emerald-500/35',
        bg: 'bg-gradient-to-br from-emerald-500/15 via-slate-900 to-slate-900',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        title: 'Victory',
        subtitle: `${lastResult.playerMoveName} defeats ${lastResult.computerMoveName}`,
      },
      lose: {
        border: 'border-rose-500/35',
        bg: 'bg-gradient-to-br from-rose-500/15 via-slate-900 to-slate-900',
        badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
        title: 'Defeat',
        subtitle: `${lastResult.computerMoveName} defeats ${lastResult.playerMoveName}`,
      },
      draw: {
        border: 'border-slate-700',
        bg: 'bg-gradient-to-br from-slate-800/40 via-slate-900 to-slate-900',
        badge: 'bg-slate-700/50 text-slate-200 border-slate-600/50',
        title: 'Draw',
        subtitle: `Both chose ${lastResult.playerMoveName}`,
      },
    }[lastResult.outcome];

    return (
      <section
        aria-label="Round Result"
        className={`rounded-2xl border ${outcomeStyles.border} ${outcomeStyles.bg} p-5 sm:p-6 space-y-5 animate-fade-in`}
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${outcomeStyles.badge}`}
            >
              Round #{lastResult.roundNumber}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100 mt-2">
              {outcomeStyles.title}
            </h2>
            <p className="text-sm text-slate-300 mt-0.5">
              {outcomeStyles.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onNewRound}
            disabled={!validation.isValid}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <Play className="w-4 h-4" />
            New Round
          </button>
        </div>

        {!validation.isValid && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Current move configuration is invalid. Fix settings before
                starting a new round.
              </span>
            </div>
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 shrink-0"
              >
                Open Settings
              </button>
            )}
          </div>
        )}

        {/* Matchup Comparison */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs font-medium text-slate-400">Your Move</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-lg font-semibold text-slate-100">
                {lastResult.playerMoveName}
              </span>
              <span className="text-xs font-mono text-slate-400">
                index #{lastResult.playerMoveIndex}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs font-medium text-slate-400">
              Computer Move (Revealed)
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-lg font-semibold text-indigo-300">
                {lastResult.computerMoveName}
              </span>
              <span className="text-xs font-mono text-slate-400">
                index #{lastResult.computerMoveIndex}
              </span>
            </div>
          </div>
        </div>

        {/* Cryptographic Fairness Proof */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                HMAC-SHA256 Fairness Proof
              </h3>
            </div>

            <button
              type="button"
              onClick={handleVerify}
              disabled={isVerifying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {isVerifying ? 'Verifying…' : 'Verify HMAC'}
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="rounded-lg bg-slate-900 border border-slate-800/80 p-2.5">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span>Original Commitment (HMAC-SHA256)</span>
                <button
                  type="button"
                  onClick={() => handleCopy('hmac', lastResult.hmacDigest)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
                >
                  {copiedField === 'hmac' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <code className="block font-mono text-[11px] text-indigo-300 break-all">
                {lastResult.hmacDigest}
              </code>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2 rounded-lg bg-slate-900 border border-slate-800/80 p-2.5">
                <div className="flex items-center justify-between text-slate-400 mb-1">
                  <span>Revealed 32-Byte Secret Key</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('key', lastResult.secretKeyHex)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
                  >
                    {copiedField === 'key' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <code className="block font-mono text-[11px] text-emerald-300 break-all">
                  {lastResult.secretKeyHex}
                </code>
              </div>

              <div className="rounded-lg bg-slate-900 border border-slate-800/80 p-2.5">
                <div className="text-slate-400 mb-1">Committed Value</div>
                <code className="block font-mono text-[11px] text-slate-200">
                  &quot;{lastResult.computerMoveIndex}&quot; ({lastResult.computerMoveName})
                </code>
              </div>
            </div>
          </div>

          {displayedVerification && (
            <div
              role="status"
              className={`rounded-lg border p-3 flex items-start gap-2.5 text-xs ${
                displayedVerification.isValid
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              {displayedVerification.isValid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 min-w-0">
                <div className="font-semibold">
                  {displayedVerification.isValid
                    ? 'Verification Passed — Commitment Matches!'
                    : 'Verification Failed — Digest Mismatch!'}
                </div>
                <div className="font-mono text-[11px] opacity-90 break-all">
                  Recalculated: {displayedVerification.computedDigest}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Active Round — Move Selection
  const p = Math.floor(moves.length / 2);

  return (
    <section
      aria-label="Active Game Round"
      className="rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900/90 to-slate-950 p-5 sm:p-6 space-y-5"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
            <Swords className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-100">
              Round #{roundNumber} — Choose Your Move
            </h2>
            <p className="text-xs text-slate-400">
              {validation.isValid
                ? `Each move beats ${p} move${p > 1 ? 's' : ''} and loses to ${p} move${p > 1 ? 's' : ''}.`
                : 'Resolve configuration errors to begin.'}
            </p>
          </div>
        </div>
      </div>

      {/* Sealed HMAC Commitment */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Lock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Sealed Computer Commitment (HMAC-SHA256)</span>
          </div>
          {commitmentDigest && (
            <button
              type="button"
              onClick={() => handleCopy('sealed', commitmentDigest)}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
            >
              {copiedField === 'sealed' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  Copy
                </>
              )}
            </button>
          )}
        </div>

        {isPreparingRound ? (
          <div className="h-5 w-full rounded bg-slate-800/80 animate-pulse" />
        ) : commitmentDigest && validation.isValid ? (
          <code className="block font-mono text-xs text-indigo-300 break-all">
            {commitmentDigest}
          </code>
        ) : (
          <p className="text-xs text-amber-300/90">
            Commitment paused until move configuration is valid.
          </p>
        )}

        <p className="text-[11px] text-slate-400">
          The computer has already locked in its move. Its choice and 32-byte
          secret key stay hidden until you submit yours.
        </p>
      </div>

      {/* Invalid Configuration Blocker */}
      {!validation.isValid ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Cannot Start Round</span>
          </div>
          <ul className="list-disc list-inside text-xs text-amber-200/90 space-y-1">
            {validation.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 transition-colors"
            >
              Adjust Move Settings
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {moves.map((move, index) => (
            <button
              key={move.id}
              type="button"
              disabled={!commitmentDigest || isPreparingRound}
              onClick={() => onSelectMove(index)}
              className="group relative flex flex-col items-start justify-between rounded-xl border border-slate-800 bg-slate-900/90 hover:bg-slate-800/90 hover:border-indigo-500/60 p-4 text-left transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]"
            >
              <div className="w-full flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 group-hover:text-indigo-300 group-hover:bg-indigo-500/15 transition-colors">
                  #{index}
                </span>
                <Sparkles className="w-3.5 h-3.5 text-slate-600 group-hover:text-indigo-400 transition-colors" />
              </div>
              <span className="text-base font-semibold text-slate-100 group-hover:text-white truncate w-full">
                {move.name}
              </span>
              <span className="text-[11px] text-slate-400 mt-1">
                Beats {p} • Loses to {p}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
