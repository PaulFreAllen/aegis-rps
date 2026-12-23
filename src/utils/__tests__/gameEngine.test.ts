import { describe, expect, it } from 'vitest';
import {
  createInitialMoves,
  evaluateRound,
  generateRulesetDescription,
  getMoveMatchups,
  getNextThematicName,
  selectUniformIndex,
  validateMoves,
} from '../gameEngine';
import type { MoveItem } from '../../types/game';

describe('gameEngine', () => {
  it('verifies default Rock, Paper, Scissors relationships in exact order', () => {
    const moves = createInitialMoves();
    expect(moves.map((m) => m.name)).toEqual(['Rock', 'Paper', 'Scissors']);
    expect(validateMoves(moves).isValid).toBe(true);

    // 0: Rock, 1: Paper, 2: Scissors
    expect(evaluateRound(0, 0, 3)).toBe('draw');
    expect(evaluateRound(0, 1, 3)).toBe('lose'); // Rock loses to Paper
    expect(evaluateRound(0, 2, 3)).toBe('win'); // Rock beats Scissors

    expect(evaluateRound(1, 0, 3)).toBe('win'); // Paper beats Rock
    expect(evaluateRound(1, 1, 3)).toBe('draw');
    expect(evaluateRound(1, 2, 3)).toBe('lose'); // Paper loses to Scissors

    expect(evaluateRound(2, 0, 3)).toBe('lose'); // Scissors loses to Rock
    expect(evaluateRound(2, 1, 3)).toBe('win'); // Scissors beats Paper
    expect(evaluateRound(2, 2, 3)).toBe('draw');
  });

  it('verifies a 5-move configuration (p = 2)', () => {
    const moves: MoveItem[] = [
      { id: '1', name: 'Rock' },
      { id: '2', name: 'Paper' },
      { id: '3', name: 'Scissors' },
      { id: '4', name: 'Lizard' },
      { id: '5', name: 'Spock' },
    ];
    expect(validateMoves(moves).isValid).toBe(true);

    // For index 0 (Rock):
    // d = 1 (Paper) -> lose, d = 2 (Scissors) -> lose
    // d = 3 (Lizard) -> win, d = 4 (Spock) -> win
    expect(evaluateRound(0, 0, 5)).toBe('draw');
    expect(evaluateRound(0, 1, 5)).toBe('lose');
    expect(evaluateRound(0, 2, 5)).toBe('lose');
    expect(evaluateRound(0, 3, 5)).toBe('win');
    expect(evaluateRound(0, 4, 5)).toBe('win');

    const rockMatchups = getMoveMatchups(0, moves);
    expect(rockMatchups.losesTo.map((m) => m.name)).toEqual(['Paper', 'Scissors']);
    expect(rockMatchups.beats.map((m) => m.name)).toEqual(['Lizard', 'Spock']);
  });

  it('verifies a 7-move configuration (p = 3)', () => {
    const moves: MoveItem[] = [
      { id: '1', name: 'Rock' },
      { id: '2', name: 'Paper' },
      { id: '3', name: 'Scissors' },
      { id: '4', name: 'Lizard' },
      { id: '5', name: 'Spock' },
      { id: '6', name: 'Osiris' },
      { id: '7', name: 'Phoenix' },
    ];
    expect(validateMoves(moves).isValid).toBe(true);

    for (let i = 0; i < 7; i += 1) {
      const { beats, losesTo } = getMoveMatchups(i, moves);
      expect(beats).toHaveLength(3);
      expect(losesTo).toHaveLength(3);
      // Beats and losesTo should be disjoint and not include self
      const allTargets = new Set([
        ...beats.map((m) => m.name),
        ...losesTo.map((m) => m.name),
      ]);
      expect(allTargets.size).toBe(6);
      expect(allTargets.has(moves[i].name)).toBe(false);
    }

    const rulesText = generateRulesetDescription(moves);
    expect(rulesText).toContain('7-move Generalized Non-Transitive');
    expect(rulesText).toContain('Osiris');
  });

  it('validates even-number counts, minimum count (< 3), empty names, and duplicates', () => {
    // Minimum count < 3
    const twoMoves: MoveItem[] = [
      { id: '1', name: 'Rock' },
      { id: '2', name: 'Paper' },
    ];
    const twoRes = validateMoves(twoMoves);
    expect(twoRes.isValid).toBe(false);
    expect(twoRes.errors.some((e) => e.includes('At least 3 moves'))).toBe(true);

    // Even count >= 4
    const fourMoves: MoveItem[] = [
      { id: '1', name: 'Rock' },
      { id: '2', name: 'Paper' },
      { id: '3', name: 'Scissors' },
      { id: '4', name: 'Osiris' },
    ];
    const fourRes = validateMoves(fourMoves);
    expect(fourRes.isValid).toBe(false);
    expect(fourRes.errors.some((e) => e.includes('odd number'))).toBe(true);

    // Empty name
    const emptyMoves: MoveItem[] = [
      { id: '1', name: 'Rock' },
      { id: '2', name: '   ' },
      { id: '3', name: 'Scissors' },
    ];
    expect(validateMoves(emptyMoves).isValid).toBe(false);

    // Duplicate name (case-insensitive)
    const dupMoves: MoveItem[] = [
      { id: '1', name: 'Rock' },
      { id: '2', name: 'rock' },
      { id: '3', name: 'Scissors' },
    ];
    expect(validateMoves(dupMoves).isValid).toBe(false);
  });

  it('updates relationships when moves are reordered or renamed and assigns thematic names', () => {
    const initial = createInitialMoves();
    // Reorder: [Scissors, Paper, Rock]
    const reordered = [initial[2], initial[1], initial[0]];
    // Now Scissors (0) loses to Paper (1) and beats Rock (2)
    expect(evaluateRound(0, 1, 3)).toBe('lose');
    expect(evaluateRound(0, 2, 3)).toBe('win');

    // Rename
    const renamed = reordered.map((m, idx) =>
      idx === 0 ? { ...m, name: 'Valkyrie' } : m
    );
    const rules = generateRulesetDescription(renamed);
    expect(rules).toContain('0: Valkyrie');
    expect(rules).not.toContain('0: Scissors');

    // Thematic name pool
    const nextName = getNextThematicName(initial);
    expect(nextName).toBe('Lizard');
    const afterLizard = getNextThematicName([
      ...initial,
      { id: '4', name: 'Lizard' },
      { id: '5', name: 'Spock' },
    ]);
    expect(afterLizard).toBe('Osiris');
  });

  it('selects uniform indices within [0, N) using crypto.getRandomValues', () => {
    for (let k = 0; k < 50; k += 1) {
      const idx = selectUniformIndex(7);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(7);
      expect(Number.isInteger(idx)).toBe(true);
    }
  });
});
