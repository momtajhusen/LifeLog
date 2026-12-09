import { createHash, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { User, type UserDoc } from '../models/User.js';
import { AppError } from '../utils/errors.js';

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
};

export type AccessPayload = {
  sub: string;
  email: string;
  typ: 'access';
};

const ARGON2_OPTS: argon2.Options & { raw?: false } = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTS);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

function parseTtlToMs(ttl: string): number {
  const match = /^(\d+)([smhd])$/.exec(ttl);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(match[1]);
  const unit = match[2];
  const mult = unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return n * mult;
}

export function signAccessToken(user: { _id: { toString(): string }; email: string }): string {
  const env = getEnv();
  const payload: AccessPayload = {
    sub: user._id.toString(),
    email: user.email,
    typ: 'access',
  };
  return jwt.sign(payload, env.ACCESS_TOKEN_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  const env = getEnv();
  try {
    const payload = jwt.verify(token, env.ACCESS_TOKEN_SECRET) as AccessPayload;
    if (payload.typ !== 'access') throw new AppError(401, 'Invalid token', 'INVALID_TOKEN');
    return payload;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'Invalid or expired access token', 'INVALID_TOKEN');
  }
}

export async function issueTokenPair(user: UserDoc): Promise<TokenPair> {
  const env = getEnv();
  const accessToken = signAccessToken(user);
  const refreshToken = randomBytes(48).toString('base64url');
  const tokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + parseTtlToMs(env.REFRESH_TOKEN_TTL));

  await User.updateOne(
    { _id: user._id },
    {
      $push: {
        refreshTokens: {
          $each: [{ tokenHash, expiresAt }],
          $slice: -10,
        },
      },
    },
  );

  return {
    accessToken,
    refreshToken,
    expiresIn: env.ACCESS_TOKEN_TTL,
  };
}

export async function rotateRefreshToken(refreshToken: string): Promise<TokenPair> {
  const tokenHash = hashRefreshToken(refreshToken);
  const user = await User.findOne({
    'refreshTokens.tokenHash': tokenHash,
    'refreshTokens.expiresAt': { $gt: new Date() },
  }).select('+refreshTokens');

  if (!user) {
    throw new AppError(401, 'Invalid or expired refresh token', 'INVALID_REFRESH');
  }

  await User.updateOne(
    { _id: user._id },
    { $pull: { refreshTokens: { tokenHash } } },
  );

  return issueTokenPair(user as UserDoc);
}

export async function revokeRefreshToken(userId: string, refreshToken: string): Promise<void> {
  const tokenHash = hashRefreshToken(refreshToken);
  await User.updateOne({ _id: userId }, { $pull: { refreshTokens: { tokenHash } } });
}

export async function registerFirstUser(input: {
  email: string;
  password: string;
  name: string;
  setupSecret: string;
}): Promise<{ user: UserDoc; tokens: TokenPair }> {
  const env = getEnv();
  if (input.setupSecret !== env.SETUP_SECRET) {
    throw new AppError(403, 'Invalid setup secret', 'INVALID_SETUP_SECRET');
  }

  const existingCount = await User.countDocuments();
  if (existingCount > 0) {
    throw new AppError(409, 'Registration is closed — an account already exists', 'REGISTRATION_CLOSED');
  }

  const passwordHash = await hashPassword(input.password);
  const user = await User.create({
    email: input.email.toLowerCase().trim(),
    name: input.name.trim(),
    passwordHash,
  });

  const tokens = await issueTokenPair(user as UserDoc);
  return { user: user as UserDoc, tokens };
}

export async function loginUser(email: string, password: string): Promise<{ user: UserDoc; tokens: TokenPair }> {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const tokens = await issueTokenPair(user as UserDoc);
  return { user: user as UserDoc, tokens };
}
