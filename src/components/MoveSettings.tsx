import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertCircle,
  GripVertical,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { MoveItem, MovesValidationResult } from '../types/game';
import { RelationshipVisualizer } from './RelationshipVisualizer';

interface MoveSettingsProps {
  moves: MoveItem[];
  validation: MovesValidationResult;
  onChangeMoves: (nextMoves: MoveItem[]) => void;
  onAddMove: () => void;
  onResetDefault: () => void;
  onApplyPreset: (names: string[]) => void;
}

interface SortableMoveRowProps {
  move: MoveItem;
  index: number;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

function SortableMoveRow({
  move,
  index,
  onRename,
  onDelete,
}: SortableMoveRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: move.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isEmpty = move.name.trim().length === 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
        isDragging
          ? 'bg-slate-800 border-indigo-500/60 shadow-lg z-10'
          : isEmpty
            ? 'bg-rose-950/20 border-rose-500/40'
            : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="p-1 text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing rounded focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
        aria-label={`Reorder ${move.name || 'move'}`}
        title="Drag to reorder"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      <span className="w-6 text-center text-xs font-mono text-slate-400 tabular-nums shrink-0">
        #{index}
      </span>

      <input
        type="text"
        value={move.name}
        onChange={(e) => onRename(move.id, e.target.value)}
        placeholder="Move name..."
        aria-label={`Move ${index} name`}
        maxLength={28}
        className="flex-1 min-w-0 bg-slate-950/70 border border-slate-800 rounded-md px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/40"
      />

      <button
        type="button"
        onClick={() => onDelete(move.id)}
        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500/40"
        aria-label={`Delete ${move.name || 'move'}`}
        title="Delete move"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

export function MoveSettings({
  moves,
  validation,
  onChangeMoves,
  onAddMove,
  onResetDefault,
  onApplyPreset,
}: MoveSettingsProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = moves.findIndex((m) => m.id === active.id);
    const newIndex = moves.findIndex((m) => m.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onChangeMoves(arrayMove(moves, oldIndex, newIndex));
    }
  }

  function handleRename(id: string, name: string) {
    onChangeMoves(moves.map((m) => (m.id === id ? { ...m, name } : m)));
  }

  function handleDelete(id: string) {
    onChangeMoves(moves.filter((m) => m.id !== id));
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Move Configuration
            </h2>
            <p className="text-xs text-slate-400">
              Drag to reorder. Odd number of moves ≥ 3 required.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 transition-colors"
              title="Reset to Rock, Paper, Scissors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={onAddMove}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Move
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-slate-400 mr-1">Presets:</span>
          <button
            type="button"
            onClick={() => onApplyPreset(['Rock', 'Paper', 'Scissors'])}
            className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-800/70 hover:bg-slate-800 text-slate-300 border border-slate-700/60 transition-colors"
          >
            3 Classic
          </button>
          <button
            type="button"
            onClick={() =>
              onApplyPreset(['Rock', 'Paper', 'Scissors', 'Lizard', 'Spock'])
            }
            className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-800/70 hover:bg-slate-800 text-slate-300 border border-slate-700/60 transition-colors"
          >
            5 Extended
          </button>
          <button
            type="button"
            onClick={() =>
              onApplyPreset([
                'Rock',
                'Paper',
                'Scissors',
                'Lizard',
                'Spock',
                'Osiris',
                'Phoenix',
              ])
            }
            className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-800/70 hover:bg-slate-800 text-slate-300 border border-slate-700/60 transition-colors"
          >
            7 Mythic
          </button>
        </div>

        {/* Validation Errors */}
        {!validation.isValid && (
          <div
            role="alert"
            className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 space-y-1"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Invalid Configuration — Gameplay Paused</span>
            </div>
            <ul className="list-disc list-inside text-xs text-amber-200/90 space-y-0.5 pl-1">
              {validation.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Sortable List */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={moves.map((m) => m.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {moves.map((move, index) => (
                <SortableMoveRow
                  key={move.id}
                  move={move}
                  index={index}
                  onRename={handleRename}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      <RelationshipVisualizer moves={moves} isValid={validation.isValid} />
    </div>
  );
}
