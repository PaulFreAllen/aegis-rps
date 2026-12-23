import { useState } from 'react';
import type { MoveItem } from '../types/game';
import { getMoveMatchups } from '../utils/gameEngine';

interface RelationshipVisualizerProps {
  moves: MoveItem[];
  isValid: boolean;
}

export function RelationshipVisualizer({
  moves,
  isValid,
}: RelationshipVisualizerProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const safeIndex =
    selectedIndex >= 0 && selectedIndex < moves.length ? selectedIndex : 0;

  if (!isValid || moves.length < 3 || moves.length % 2 === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center">
        <p className="text-xs text-slate-400">
          Fix the move configuration (odd number of unique moves, minimum 3) to
          preview the circular win/loss graph.
        </p>
      </div>
    );
  }

  const n = moves.length;
  const p = Math.floor(n / 2);
  const { beats, losesTo } = getMoveMatchups(safeIndex, moves);
  const beatsSet = new Set(beats.map((m) => m.id));
  const losesSet = new Set(losesTo.map((m) => m.id));

  const size = 260;
  const center = size / 2;
  const radius = 92;

  const points = moves.map((move, idx) => {
    const angle = (idx / n) * Math.PI * 2 - Math.PI / 2;
    return {
      move,
      idx,
      x: center + radius * Math.cos(angle),
      y: center + radius * Math.sin(angle),
    };
  });

  const selectedPoint = points[safeIndex];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Circular Relationship Map
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Click a move to inspect its {p} win{p > 1 ? 's' : ''} &amp; {p} loss
            {p > 1 ? 'es' : ''}.
          </p>
        </div>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/70">
          N={n}, p={p}
        </span>
      </div>

      <div className="flex justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full max-w-[250px] h-auto select-none"
          role="img"
          aria-label="Circular non-transitive move relationships"
        >
          <defs>
            <marker
              id="arrow-win"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
            </marker>
            <marker
              id="arrow-lose"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
            </marker>
          </defs>

          {/* Outer subtle ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Directed edges for selected node */}
          {points.map((pt) => {
            if (pt.idx === safeIndex) return null;
            const isBeat = beatsSet.has(pt.move.id);
            const isLose = losesSet.has(pt.move.id);
            if (!isBeat && !isLose) return null;

            const startX = isBeat ? selectedPoint.x : pt.x;
            const startY = isBeat ? selectedPoint.y : pt.y;
            const endX = isBeat ? pt.x : selectedPoint.x;
            const endY = isBeat ? pt.y : selectedPoint.y;

            const dx = endX - startX;
            const dy = endY - startY;
            const dist = Math.hypot(dx, dy) || 1;
            const pad = 22;
            const x1 = startX + (dx / dist) * pad;
            const y1 = startY + (dy / dist) * pad;
            const x2 = endX - (dx / dist) * pad;
            const y2 = endY - (dy / dist) * pad;

            return (
              <line
                key={`edge-${pt.move.id}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isBeat ? 'rgba(52, 211, 153, 0.7)' : 'rgba(251, 113, 133, 0.55)'}
                strokeWidth={isBeat ? 1.8 : 1.4}
                markerEnd={isBeat ? 'url(#arrow-win)' : 'url(#arrow-lose)'}
              />
            );
          })}

          {/* Nodes */}
          {points.map((pt) => {
            const isSelected = pt.idx === safeIndex;
            const isBeat = beatsSet.has(pt.move.id);
            const isLose = losesSet.has(pt.move.id);

            let fill = '#0f172a';
            let stroke = '#334155';
            let textColor = '#cbd5e1';

            if (isSelected) {
              fill = '#312e81';
              stroke = '#818cf8';
              textColor = '#eef2ff';
            } else if (isBeat) {
              fill = '#064e3b';
              stroke = '#34d399';
              textColor = '#d1fae5';
            } else if (isLose) {
              fill = '#4c0519';
              stroke = '#fb7185';
              textColor = '#ffe4e6';
            }

            const label =
              pt.move.name.length > 7
                ? `${pt.move.name.slice(0, 6)}…`
                : pt.move.name;

            return (
              <g
                key={pt.move.id}
                onClick={() => setSelectedIndex(pt.idx)}
                className="cursor-pointer"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 21 : 18}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                <text
                  x={pt.x}
                  y={pt.y + 3}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={isSelected ? '600' : '500'}
                  fill={textColor}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-emerald-500/8 border border-emerald-500/20 p-2.5">
          <div className="text-[11px] font-medium text-emerald-300 mb-1">
            {selectedPoint.move.name} beats
          </div>
          <div className="text-slate-200 leading-relaxed">
            {beats.map((m) => m.name).join(', ')}
          </div>
        </div>
        <div className="rounded-lg bg-rose-500/8 border border-rose-500/20 p-2.5">
          <div className="text-[11px] font-medium text-rose-300 mb-1">
            {selectedPoint.move.name} loses to
          </div>
          <div className="text-slate-200 leading-relaxed">
            {losesTo.map((m) => m.name).join(', ')}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed">
        Formula: <code className="text-slate-300">d = (j - i + {n}) % {n}</code>.
        {' '}Player loses if <code className="text-slate-300">1 ≤ d ≤ {p}</code>,
        wins if <code className="text-slate-300">{p} &lt; d &lt; {n}</code>.
      </p>
    </div>
  );
}
