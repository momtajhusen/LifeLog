import { apiRequest } from './client';
import { clearTokens, setTokens } from './secureTokens';
import type { AuthResponse, User } from '@/types/api';

export async function getRegistrationStatus(): Promise<{ registrationOpen: boolean }> {
  return apiRequest('/auth/registration-status', { auth: false });
}

export async function register(input: {
  email: string;
  password: string;
  name: string;
  setupSecret: string;
}): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: input,
    auth: false,
  });
  await setTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: input,
    auth: false,
  });
  await setTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function fetchMe(): Promise<{ user: User }> {
  return apiRequest('/auth/me');
}

export async function logout(refreshToken: string): Promise<void> {
  try {
    await apiRequest('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
    });
  } finally {
    await clearTokens();
  }
}
