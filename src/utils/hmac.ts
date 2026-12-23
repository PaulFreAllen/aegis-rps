import type { MoveItem, SealedCommitment, VerificationResult } from '../types/game';
import { selectUniformIndex } from './gameEngine';

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const normalized = hex.trim().toLowerCase();
  if (normalized.length % 2 !== 0 || !/^[0-9a-f]*$/.test(normalized)) {
    throw new Error('Invalid hexadecimal string.');
  }
  const bytes = new Uint8Array(normalized.length / 2);
  for (let i = 0; i < normalized.length; i += 2) {
    bytes[i / 2] = parseInt(normalized.slice(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Generates a cryptographically secure 32-byte (256-bit) random secret key as hex.
 */
export function generateSecretKeyHex(): string {
  const keyBytes = new Uint8Array(32);
  crypto.getRandomValues(keyBytes);
  return bytesToHex(keyBytes);
}

/**
 * Computes HMAC-SHA256 using the Web Crypto API.
 */
export async function computeHmacSha256(
  secretKeyHex: string,
  message: string
): Promise<string> {
  const keyBytes = hexToBytes(secretKeyHex);
  const rawKey = new Uint8Array(keyBytes).buffer;
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const encoder = new TextEncoder();
  const messageBytes = encoder.encode(message);
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageBytes);
  return bytesToHex(new Uint8Array(signature));
}

/**
 * Independently recalculates HMAC-SHA256 and compares against the original digest.
 */
export async function verifyHmacSha256(
  secretKeyHex: string,
  committedPayload: string,
  expectedDigestHex: string
): Promise<VerificationResult> {
  try {
    const computedDigest = await computeHmacSha256(secretKeyHex, committedPayload);
    const isValid =
      computedDigest.toLowerCase() === expectedDigestHex.trim().toLowerCase();

    return {
      checked: true,
      isValid,
      computedDigest,
      expectedDigest: expectedDigestHex,
      committedPayload,
    };
  } catch {
    return {
      checked: true,
      isValid: false,
      computedDigest: '',
      expectedDigest: expectedDigestHex,
      committedPayload,
    };
  }
}

/**
 * Creates a new round commitment:
 * 1. Generates 32-byte random secret key
 * 2. Uniformly selects computer move index via crypto.getRandomValues()
 * 3. Computes HMAC-SHA256(secretKey, String(computerMoveIndex))
 */
export async function createRoundCommitment(
  moves: MoveItem[],
  roundNumber: number
): Promise<SealedCommitment> {
  const secretKeyHex = generateSecretKeyHex();
  const computerMoveIndex = selectUniformIndex(moves.length);
  const committedPayload = String(computerMoveIndex);
  const hmacDigest = await computeHmacSha256(secretKeyHex, committedPayload);

  return {
    roundId: `round-${Date.now()}-${roundNumber}`,
    roundNumber,
    hmacDigest,
    computerMoveIndex,
    secretKeyHex,
    movesSnapshot: moves.map((m) => ({ ...m })),
  };
}
