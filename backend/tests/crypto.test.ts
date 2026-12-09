import { describe, expect, it } from 'vitest';
import { decryptField, encryptField } from '../src/services/crypto.js';

describe('crypto', () => {
  it('round-trips AES-256-GCM encryption', () => {
    const plain = '12-34-56-78901';
    const enc = encryptField(plain);
    expect(enc).not.toBe(plain);
    expect(decryptField(enc)).toBe(plain);
  });

  it('produces different ciphertexts for the same plaintext (random IV)', () => {
    const a = encryptField('same');
    const b = encryptField('same');
    expect(a).not.toBe(b);
  });
});
