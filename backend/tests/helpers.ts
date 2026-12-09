import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { resetEnvCache } from '../src/config/env.js';
import { seedAssetTypes } from '../src/seeds/seedAssetTypes.js';

let mongo: MongoMemoryServer | null = null;

export async function startTestDb(): Promise<void> {
  resetEnvCache();
  mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri();
  process.env.MONGODB_URI = uri;
  resetEnvCache();
  await mongoose.connect(uri);
  await seedAssetTypes();
}

export async function stopTestDb(): Promise<void> {
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
    mongo = null;
  }
}

export async function clearCollections(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
  await seedAssetTypes();
}

export function getApp() {
  resetEnvCache();
  return createApp();
}

export async function registerAndLogin(
  app = getApp(),
  overrides: Partial<{ email: string; password: string; name: string; setupSecret: string }> = {},
) {
  const body = {
    email: 'owner@lifelog.local',
    password: 'super-secure-pass',
    name: 'Family Owner',
    setupSecret: process.env.SETUP_SECRET!,
    ...overrides,
  };
  const res = await request(app).post('/api/v1/auth/register').send(body);
  return { res, body, app };
}
