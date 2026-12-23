export interface MoveItem {
  id: string;
  name: string;
}

export type RoundOutcome = 'win' | 'lose' | 'draw';

export interface MovesValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface SealedCommitment {
  roundId: string;
  roundNumber: number;
  hmacDigest: string;
  /** Sealed until player submits a move */
  computerMoveIndex: number;
  /** Sealed until player submits a move */
  secretKeyHex: string;
  movesSnapshot: MoveItem[];
}

export interface RoundResult {
  roundId: string;
  roundNumber: number;
  playerMoveIndex: number;
  playerMoveName: string;
  computerMoveIndex: number;
  computerMoveName: string;
  outcome: RoundOutcome;
  hmacDigest: string;
  secretKeyHex: string;
  movesCount: number;
  timestamp: number;
}

export interface VerificationResult {
  checked: boolean;
  isValid: boolean;
  computedDigest: string;
  expectedDigest: string;
  committedPayload: string;
}

export interface ScoreBoard {
  wins: number;
  losses: number;
  draws: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  isError?: boolean;
}
