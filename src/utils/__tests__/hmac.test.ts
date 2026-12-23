import { describe, expect, it } from 'vitest';
import { createInitialMoves } from '../gameEngine';
import {
  computeHmacSha256,
  createRoundCommitment,
  generateSecretKeyHex,
  verifyHmacSha256,
} from '../hmac';

describe('hmac fairness', () => {
  it('generates a 32-byte (64-hex-char) secret key', () => {
    const key = generateSecretKeyHex();
    expect(key).toMatch(/^[0-9a-f]{64}$/);
  });

  it('creates a round commitment and verifies it independently', async () => {
    const moves = createInitialMoves();
    const commitment = await createRoundCommitment(moves, 1);

    expect(commitment.hmacDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(commitment.secretKeyHex).toMatch(/^[0-9a-f]{64}$/);
    expect(commitment.computerMoveIndex).toBeGreaterThanOrEqual(0);
    expect(commitment.computerMoveIndex).toBeLessThan(moves.length);

    const verification = await verifyHmacSha256(
      commitment.secretKeyHex,
      String(commitment.computerMoveIndex),
      commitment.hmacDigest
    );

    expect(verification.checked).toBe(true);
    expect(verification.isValid).toBe(true);
    expect(verification.computedDigest).toBe(commitment.hmacDigest);
  });

  it('detects tampering with the move index, secret key, or digest', async () => {
    const key = generateSecretKeyHex();
    const digest = await computeHmacSha256(key, '1');

    // Wrong move index
    const wrongIndex = await verifyHmacSha256(key, '2', digest);
    expect(wrongIndex.isValid).toBe(false);

    // Wrong secret key
    const wrongKey = await verifyHmacSha256(generateSecretKeyHex(), '1', digest);
    expect(wrongKey.isValid).toBe(false);

    // Wrong digest
    const wrongDigest = await verifyHmacSha256(key, '1', '0'.repeat(64));
    expect(wrongDigest.isValid).toBe(false);
  });
});
