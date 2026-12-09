import type { Request, Response } from 'express';
import {
  loginUser,
  registerFirstUser,
  revokeRefreshToken,
  rotateRefreshToken,
} from '../services/auth.js';
import { User } from '../models/User.js';
import { recordActivity } from '../services/activityLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function publicUser(user: { _id: { toString(): string }; email: string; name: string }) {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
  };
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, name, setupSecret } = req.body as {
    email: string;
    password: string;
    name: string;
    setupSecret: string;
  };
  const { user, tokens } = await registerFirstUser({ email, password, name, setupSecret });
  void recordActivity({
    userId: user._id.toString(),
    category: 'auth',
    action: 'auth.register',
    title: 'Vault created',
    message: `Account registered for ${user.email}.`,
  });
  res.status(201).json({
    success: true,
    data: { user: publicUser(user), ...tokens },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };
  const { user, tokens } = await loginUser(email, password);
  void recordActivity({
    userId: user._id.toString(),
    category: 'auth',
    action: 'auth.login',
    title: 'Signed in',
    message: `Logged in as ${user.email}.`,
  });
  res.json({
    success: true,
    data: { user: publicUser(user), ...tokens },
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body as { refreshToken: string };
  const tokens = await rotateRefreshToken(refreshToken);
  res.json({ success: true, data: tokens });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body as { refreshToken: string };
  if (req.user) {
    await revokeRefreshToken(req.user.id, refreshToken);
    void recordActivity({
      userId: req.user.id,
      category: 'auth',
      action: 'auth.logout',
      title: 'Signed out',
      message: 'Session ended on this device.',
    });
  }
  res.json({ success: true, data: { ok: true } });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) {
    res.status(404).json({ success: false, error: { message: 'User not found', code: 'NOT_FOUND' } });
    return;
  }
  res.json({ success: true, data: { user: publicUser(user) } });
});

export const registrationStatus = asyncHandler(async (_req: Request, res: Response) => {
  const count = await User.countDocuments();
  res.json({
    success: true,
    data: { registrationOpen: count === 0 },
  });
});
