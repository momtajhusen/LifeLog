import mongoose from 'mongoose';
import { getEnv } from './env.js';

export async function connectDb(uri?: string): Promise<typeof mongoose> {
  const mongoUri = uri ?? getEnv().MONGODB_URI;
  mongoose.set('strictQuery', true);
  return mongoose.connect(mongoUri);
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
