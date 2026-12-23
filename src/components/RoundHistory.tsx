import { useState } from 'react';
import { CheckCircle2, History, ShieldCheck, XCircle } from 'lucide-react';
import type { RoundResult, VerificationResult } from '../types/game';
import { verifyHmacSha256 } from '../utils/hmac';

interface RoundHistoryProps {
  history: RoundResult[];
}

export function RoundHistory({ history }: RoundHistoryProps) {
  const [verifiedMap, setVerifiedMap] = useState<
    Record<string, VerificationResult>
  >({});

  async function handleVerifyRow(round: RoundResult) {
    const res = await verifyHmacSha256(
      round.secretKeyHex,
      String(round.computerMoveIndex),
      round.hmacDigest
    );
    setVerifiedMap((prev) => ({ ...prev, [round.roundId]: res }));
  }

  return (
    <section
      aria-label="Session Round History"
      className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            Session History
          </h2>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          {history.length} round{history.length === 1 ? '' : 's'}
        </span>
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
          No rounds played yet in this session. Pick a move above to start.
        </div>
      ) : (
        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {history.map((round) => {
            const v = verifiedMap[round.roundId];
            const badgeClass =
              round.outcome === 'win'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                : round.outcome === 'lose'
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/25'
                  : 'bg-slate-700/40 text-slate-300 border-slate-600/40';

            const label =
              round.outcome === 'win'
                ? 'Win'
                : round.outcome === 'lose'
                  ? 'Loss'
                  : 'Draw';

            return (
              <div
                key={round.roundId}
                className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3 flex items-center justify-between gap-3 flex-wrap"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-slate-400">
                      #{round.roundNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${badgeClass}`}
                    >
                      {label}
                    </span>
                    <span className="text-xs font-medium text-slate-200">
                      {round.playerMoveName}{' '}
                      <span className="text-slate-500">vs</span>{' '}
                      {round.computerMoveName}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate max-w-[300px] sm:max-w-[380px]">
                    HMAC: {round.hmacDigest.slice(0, 24)}…
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {v ? (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md ${
                        v.isValid
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {v.isValid ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {v.isValid ? 'Verified' : 'Invalid'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleVerifyRow(round)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/70 transition-colors"
                    >
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      Verify
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
