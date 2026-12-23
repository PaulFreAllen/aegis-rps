import type { MoveItem, MovesValidationResult, RoundOutcome } from '../types/game';

export const DEFAULT_MOVE_NAMES = ['Rock', 'Paper', 'Scissors'] as const;

export const THEMATIC_NAME_POOL = [
  'Lizard',
  'Spock',
  'Osiris',
  'Phoenix',
  'Aegis',
  'Zephyr',
  'Obsidian',
  'Solaris',
  'Valkyrie',
  'Chronos',
  'Nebula',
  'Tempest',
  'Titan',
  'Aurora',
  'Eclipse',
  'Hyperion',
  'Orion',
  'Mirage',
  'Vortex',
  'Aether',
] as const;

let moveIdCounter = 0;

export function createMoveId(): string {
  moveIdCounter += 1;
  return `move-${Date.now()}-${moveIdCounter}`;
}

export function createInitialMoves(): MoveItem[] {
  return DEFAULT_MOVE_NAMES.map((name, idx) => ({
    id: `default-move-${idx + 1}`,
    name,
  }));
}

export function getNextThematicName(existingMoves: MoveItem[]): string {
  const used = new Set(existingMoves.map((m) => m.name.trim().toLowerCase()));
  for (const candidate of THEMATIC_NAME_POOL) {
    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  let fallbackIndex = existingMoves.length + 1;
  while (used.has(`move ${fallbackIndex}`)) {
    fallbackIndex += 1;
  }
  return `Move ${fallbackIndex}`;
}

export function validateMoves(moves: MoveItem[]): MovesValidationResult {
  const errors: string[] = [];

  if (moves.length < 3) {
    errors.push(`At least 3 moves are required (currently ${moves.length}).`);
  }

  if (moves.length >= 3 && moves.length % 2 === 0) {
    errors.push(
      `Move count must be an odd number for balanced non-transitive rules (currently ${moves.length}).`
    );
  }

  const trimmedNames = moves.map((m) => m.name.trim());
  if (trimmedNames.some((name) => name.length === 0)) {
    errors.push('Every move must have a non-empty name.');
  }

  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const name of trimmedNames) {
    if (!name) continue;
    const lower = name.toLowerCase();
    if (seen.has(lower)) {
      duplicates.add(name);
    }
    seen.add(lower);
  }

  if (duplicates.size > 0) {
    errors.push(`Move names must be unique (duplicate: ${Array.from(duplicates).join(', ')}).`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Uniformly selects an integer in [0, length) using crypto.getRandomValues()
 * with rejection sampling to eliminate modulo bias.
 */
export function selectUniformIndex(length: number): number {
  if (!Number.isInteger(length) || length <= 0) {
    throw new Error(`Invalid length for uniform selection: ${length}`);
  }
  if (length === 1) return 0;

  const range = 0x100000000; // 2^32
  const maxValid = range - (range % length);
  const buffer = new Uint32Array(1);

  while (true) {
    crypto.getRandomValues(buffer);
    const value = buffer[0];
    if (value < maxValid) {
      return value % length;
    }
  }
}

/**
 * Evaluates a generalized non-transitive RPS round:
 * Let N = movesLength and p = floor(N / 2).
 * d = (computerIndex - playerIndex + N) % N
 * d === 0 => draw
 * 1 <= d <= p => player loses
 * p < d < N => player wins
 */
export function evaluateRound(
  playerIndex: number,
  computerIndex: number,
  movesLength: number
): RoundOutcome {
  if (
    movesLength < 3 ||
    movesLength % 2 === 0 ||
    playerIndex < 0 ||
    playerIndex >= movesLength ||
    computerIndex < 0 ||
    computerIndex >= movesLength
  ) {
    throw new Error('Invalid indices or move count for round evaluation.');
  }

  const p = Math.floor(movesLength / 2);
  const d = (computerIndex - playerIndex + movesLength) % movesLength;

  if (d === 0) return 'draw';
  if (d >= 1 && d <= p) return 'lose';
  return 'win';
}

export function getMoveMatchups(
  moveIndex: number,
  moves: MoveItem[]
): { beats: MoveItem[]; losesTo: MoveItem[] } {
  const n = moves.length;
  if (n < 3 || n % 2 === 0 || moveIndex < 0 || moveIndex >= n) {
    return { beats: [], losesTo: [] };
  }

  const p = Math.floor(n / 2);
  const beats: MoveItem[] = [];
  const losesTo: MoveItem[] = [];

  // For player at moveIndex:
  // d = (other - moveIndex + n) % n
  // 1 <= d <= p => player loses to other
  // p < d < n => player beats other
  for (let d = 1; d <= p; d += 1) {
    const targetIdx = (moveIndex + d) % n;
    losesTo.push(moves[targetIdx]);
  }

  for (let d = p + 1; d < n; d += 1) {
    const targetIdx = (moveIndex + d) % n;
    beats.push(moves[targetIdx]);
  }

  return { beats, losesTo };
}

export function generateRulesetDescription(moves: MoveItem[]): string {
  const validation = validateMoves(moves);
  if (!validation.isValid) {
    return `Current configuration is invalid (${moves.length} moves): ${validation.errors.join(' ')}`;
  }

  const n = moves.length;
  const p = Math.floor(n / 2);
  const orderList = moves.map((m, i) => `${i}: ${m.name}`).join(' -> ');

  const lines: string[] = [
    `Active Game Configuration: ${n}-move Generalized Non-Transitive Rock-Paper-Scissors (each move beats ${p} move${p > 1 ? 's' : ''} and loses to ${p} move${p > 1 ? 's' : ''}).`,
    `Circular Move Order (0 to ${n - 1}): ${orderList}`,
    `Rule Formula: For player index i and computer index j, d = (j - i + ${n}) % ${n}. d = 0 is Draw; 1 <= d <= ${p} means Player loses; ${p + 1} <= d <= ${n - 1} means Player wins.`,
    '',
    'Complete Matchup Table:',
  ];

  moves.forEach((move, idx) => {
    const { beats, losesTo } = getMoveMatchups(idx, moves);
    lines.push(
      `- ${move.name} (index ${idx}): BEATS [${beats.map((m) => m.name).join(', ')}] | LOSES TO [${losesTo.map((m) => m.name).join(', ')}]`
    );
  });

  return lines.join('\n');
}
