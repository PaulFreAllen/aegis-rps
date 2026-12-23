import { ShieldCheck, AlertTriangle, Trophy, Minus, Skull } from 'lucide-react';
import type { ScoreBoard } from '../types/game';

interface ScoreHeaderProps {
  score: ScoreBoard;
  movesCount: number;
  isConfigValid: boolean;
}

export function ScoreHeader({
  score,
  movesCount,
  isConfigValid,
}: ScoreHeaderProps) {
  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-100">
                Aegis RPS
              </h1>
              {isConfigValid ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {movesCount} Moves • HMAC-SHA256
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/25">
                  <AlertTriangle className="w-3 h-3" />
                  Invalid Ruleset ({movesCount})
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Generalized Non-Transitive Arena • Provably Fair Commitments
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-2 sm:gap-3 self-start sm:self-auto"
          aria-label="Session Scoreboard"
        >
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
            <Trophy className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs text-slate-400">Wins</span>
            <span className="text-sm font-semibold tabular-nums text-emerald-300 ml-0.5">
              {score.wins}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
            <Minus className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-400">Draws</span>
            <span className="text-sm font-semibold tabular-nums text-slate-200 ml-0.5">
              {score.draws}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
            <Skull className="w-3.5 h-3.5 text-rose-400" />
            <span className="text-xs text-slate-400">Losses</span>
            <span className="text-sm font-semibold tabular-nums text-rose-300 ml-0.5">
              {score.losses}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
