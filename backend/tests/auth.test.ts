import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  clearCollections,
  getApp,
  registerAndLogin,
  startTestDb,
  stopTestDb,
} from './helpers.js';

describe('auth', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    await clearCollections();
  });

  it('reports registration open when no user exists', async () => {
    const res = await request(getApp()).get('/api/v1/auth/registration-status');
    expect(res.status).toBe(200);
    expect(res.body.data.registrationOpen).toBe(true);
  });

  it('registers the first user with a valid setup secret', async () => {
    const { res } = await registerAndLogin();
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('owner@lifelog.local');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('rejects register with wrong setup secret', async () => {
    const res = await request(getApp()).post('/api/v1/auth/register').send({
      email: 'owner@lifelog.local',
      password: 'super-secure-pass',
      name: 'Owner',
      setupSecret: 'wrong-secret',
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INVALID_SETUP_SECRET');
  });

  it('rejects a second registration', async () => {
    await registerAndLogin();
    const res = await request(getApp()).post('/api/v1/auth/register').send({
      email: 'other@lifelog.local',
      password: 'super-secure-pass',
      name: 'Other',
      setupSecret: process.env.SETUP_SECRET,
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('REGISTRATION_CLOSED');
  });

  it('logs in and returns tokens', async () => {
    await registerAndLogin();
    const res = await request(getApp()).post('/api/v1/auth/login').send({
      email: 'owner@lifelog.local',
      password: 'super-secure-pass',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it('rejects bad credentials without leaking which field failed', async () => {
    await registerAndLogin();
    const res = await request(getApp()).post('/api/v1/auth/login').send({
      email: 'owner@lifelog.local',
      password: 'wrong-password-xx',
    });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('rotates refresh tokens and rejects the old one', async () => {
    const { res: reg } = await registerAndLogin();
    const oldRefresh = reg.body.data.refreshToken as string;

    const refreshed = await request(getApp())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefresh });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.refreshToken).toBeTruthy();
    expect(refreshed.body.data.refreshToken).not.toBe(oldRefresh);

    const reuse = await request(getApp())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefresh });
    expect(reuse.status).toBe(401);
  });

  it('returns current user via /me', async () => {
    const { res: reg } = await registerAndLogin();
    const token = reg.body.data.accessToken as string;
    const me = await request(getApp())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('owner@lifelog.local');
  });
});
