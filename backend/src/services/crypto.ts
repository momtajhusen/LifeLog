import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { getEnv } from '../config/env.js';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;
const TAG_LEN = 16;

function keyBuffer(): Buffer {
  return Buffer.from(getEnv().FIELD_ENCRYPTION_KEY, 'hex');
}

/**
 * Encrypt a UTF-8 string with AES-256-GCM.
 * Output format: base64(iv || tag || ciphertext)
 */
export function encryptField(plaintext: string): string {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, keyBuffer(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

export function decryptField(payload: string): string {
  const buf = Buffer.from(payload, 'base64');
  if (buf.length < IV_LEN + TAG_LEN + 1) {
    throw new Error('Invalid encrypted payload');
  }
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const ciphertext = buf.subarray(IV_LEN + TAG_LEN);
  const decipher = createDecipheriv(ALGO, keyBuffer(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

/** Encrypt only if value is non-empty; return undefined for empty. */
export function encryptOptional(value: string | undefined | null): string | undefined {
  if (value == null || value === '') return undefined;
  return encryptField(value);
}

export function decryptOptional(value: string | undefined | null): string | undefined {
  if (value == null || value === '') return undefined;
  return decryptField(value);
}
