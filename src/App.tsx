import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, SlidersHorizontal } from 'lucide-react';
import { AiHelpBot } from './components/AiHelpBot';
import { GameArena } from './components/GameArena';
import { MoveSettings } from './components/MoveSettings';
import { RoundHistory } from './components/RoundHistory';
import { ScoreHeader } from './components/ScoreHeader';
import type {
  MoveItem,
  RoundResult,
  ScoreBoard,
  SealedCommitment,
} from './types/game';
import {
  createInitialMoves,
  createMoveId,
  evaluateRound,
  getNextThematicName,
  validateMoves,
} from './utils/gameEngine';
import { createRoundCommitment } from './utils/hmac';

export function App() {
  const [moves, setMoves] = useState<MoveItem[]>(() => createInitialMoves());
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [sealedCommitment, setSealedCommitment] =
    useState<SealedCommitment | null>(null);
  const [isPreparingRound, setIsPreparingRound] = useState<boolean>(true);
  const [lastResult, setLastResult] = useState<RoundResult | null>(null);
  const [history, setHistory] = useState<RoundResult[]>([]);
  const [score, setScore] = useState<ScoreBoard>({
    wins: 0,
    losses: 0,
    draws: 0,
  });
  const [activeRightTab, setActiveRightTab] = useState<'settings' | 'ai'>(
    'settings'
  );

  const validation = useMemo(() => validateMoves(moves), [moves]);
  const commitmentGenId = useRef(0);

  // Prepare a fresh sealed commitment whenever we are in an unplayed round and config is valid
  useEffect(() => {
    if (lastResult !== null || !validation.isValid) {
      return;
    }

    const genId = ++commitmentGenId.current;

    createRoundCommitment(moves, roundNumber)
      .then((commitment) => {
        if (commitmentGenId.current === genId) {
          setSealedCommitment(commitment);
          setIsPreparingRound(false);
        }
      })
      .catch(() => {
        if (commitmentGenId.current === genId) {
          setSealedCommitment(null);
          setIsPreparingRound(false);
        }
      });
  }, [moves, roundNumber, validation.isValid, lastResult]);

  const activeCommitment =
    validation.isValid &&
    lastResult === null &&
    sealedCommitment?.roundNumber === roundNumber
      ? sealedCommitment
      : null;
  const activePreparing =
    validation.isValid && lastResult === null && activeCommitment === null && isPreparingRound;

  function handleSelectMove(playerMoveIndex: number) {
    if (!validation.isValid || !sealedCommitment || lastResult !== null) {
      return;
    }

    const activeMoves = sealedCommitment.movesSnapshot;
    const computerMoveIndex = sealedCommitment.computerMoveIndex;
    const outcome = evaluateRound(
      playerMoveIndex,
      computerMoveIndex,
      activeMoves.length
    );

    const result: RoundResult = {
      roundId: sealedCommitment.roundId,
      roundNumber: sealedCommitment.roundNumber,
      playerMoveIndex,
      playerMoveName: activeMoves[playerMoveIndex].name.trim(),
      computerMoveIndex,
      computerMoveName: activeMoves[computerMoveIndex].name.trim(),
      outcome,
      hmacDigest: sealedCommitment.hmacDigest,
      secretKeyHex: sealedCommitment.secretKeyHex,
      movesCount: activeMoves.length,
      timestamp: Date.now(),
    };

    setLastResult(result);
    setSealedCommitment(null);
    setHistory((prev) => [result, ...prev]);
    setScore((prev) => ({
      wins: prev.wins + (outcome === 'win' ? 1 : 0),
      losses: prev.losses + (outcome === 'lose' ? 1 : 0),
      draws: prev.draws + (outcome === 'draw' ? 1 : 0),
    }));
  }

  function handleNewRound() {
    if (!validation.isValid) return;
    setLastResult(null);
    setRoundNumber((prev) => prev + 1);
  }

  function handleAddMove() {
    const nextName = getNextThematicName(moves);
    setMoves((prev) => [...prev, { id: createMoveId(), name: nextName }]);
  }

  function handleResetDefault() {
    setMoves(createInitialMoves());
  }

  function handleApplyPreset(names: string[]) {
    setMoves(
      names.map((name) => ({
        id: createMoveId(),
        name,
      }))
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <ScoreHeader
        score={score}
        movesCount={moves.length}
        isConfigValid={validation.isValid}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Primary Column: Arena & Session History */}
          <div className="lg:col-span-7 space-y-6">
            <GameArena
              moves={moves}
              validation={validation}
              roundNumber={roundNumber}
              commitmentDigest={activeCommitment?.hmacDigest ?? null}
              isPreparingRound={activePreparing}
              lastResult={lastResult}
              onSelectMove={handleSelectMove}
              onNewRound={handleNewRound}
              onOpenSettings={() => setActiveRightTab('settings')}
            />

            <RoundHistory history={history} />
          </div>

          {/* Right Column: Settings/Graph & AI Help Bot */}
          <div className="lg:col-span-5 space-y-4">
            <div
              className="grid grid-cols-2 p-1 rounded-xl bg-slate-900 border border-slate-800"
              role="tablist"
              aria-label="Sidebar Panels"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeRightTab === 'settings'}
                onClick={() => setActiveRightTab('settings')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  activeRightTab === 'settings'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Rules &amp; Settings</span>
                {!validation.isValid && (
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeRightTab === 'ai'}
                onClick={() => setActiveRightTab('ai')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  activeRightTab === 'ai'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>AI Help Bot</span>
              </button>
            </div>

            {activeRightTab === 'settings' ? (
              <MoveSettings
                moves={moves}
                validation={validation}
                onChangeMoves={setMoves}
                onAddMove={handleAddMove}
                onResetDefault={handleResetDefault}
                onApplyPreset={handleApplyPreset}
              />
            ) : (
              <AiHelpBot moves={moves} validation={validation} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
