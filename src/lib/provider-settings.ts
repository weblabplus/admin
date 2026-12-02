'use client';

import { adminFetch } from '@/lib/api';

export interface EfulfillmentConfigState {
  baseUrl: string;
  apiKeyMasked: string | null;
  apiKeySource: 'database' | 'env' | 'none';
  refreshHours: number;
  ttlHours: number;
}

export interface LabRepoKeyState {
  apiKeyMasked: string;
  apiKeySource: 'database' | 'env' | 'none';
}

export interface LabIdentity {
  labName?: string;
  vatNumber?: string;
  licenseNumber?: string;
  examCenterId?: string;
  userUnitId?: string;
  healthCareUnitId?: string;
}

export interface UserLabProfileState {
  user: {
    uid: string;
    id?: string;
    email: string;
    displayName?: string;
    role: string;
  };
  profile: {
    labName?: string;
    vatNumber?: string;
    licenseNumber?: string;
    doctorSpecialty?: string;
  } | null;
  identity: LabIdentity | null;
  credentials?: { username: string | null; source: string; apiKeyTail: string } | null;
  lock: { lockedAt: string; unlockAt: string; operation?: string; remainingMs?: number } | null;
}

export async function getUserLabProfile(uid: string): Promise<UserLabProfileState> {
  return adminFetch<UserLabProfileState>(`/admin/users/${encodeURIComponent(uid)}/lab-profile`);
}

export async function saveUserLabProfile(
  uid: string,
  input: { labName?: string; vatNumber?: string; licenseNumber?: string; doctorSpecialty?: string }
): Promise<{ message: string; profile: UserLabProfileState['profile']; identity: LabIdentity | null }> {
  return adminFetch(`/admin/users/${encodeURIComponent(uid)}/lab-profile`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function clearUserLabProfile(
  uid: string
): Promise<{ message: string; identity: LabIdentity | null }> {
  return adminFetch(`/admin/users/${encodeURIComponent(uid)}/lab-profile`, { method: 'DELETE' });
}

export interface LabProfileState {
  profile: {
    labName?: string;
    vatNumber?: string;
    licenseNumber?: string;
    doctorSpecialty?: string;
  } | null;
  identity: LabIdentity | null;
  credentials?: { username: string | null; source: string; apiKeyTail: string } | null;
  lock: { lockedAt: string; unlockAt: string; operation?: string } | null;
}

export interface TestApiKeyResult {
  ok: boolean;
  message?: string;
  error?: string;
  code?: string;
  inconclusive?: boolean;
}

export async function getEfulfillmentConfig(): Promise<EfulfillmentConfigState> {
  return adminFetch<EfulfillmentConfigState>('/admin/efulfillment/config');
}

export async function saveEfulfillmentConfig(input: {
  apiKey?: string;
  baseUrl?: string;
}): Promise<{ message: string }> {
  return adminFetch('/admin/efulfillment/config', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function testEfulfillmentApiKey(userId?: string): Promise<TestApiKeyResult> {
  return adminFetch<TestApiKeyResult>('/admin/efulfillment/test', {
    method: 'POST',
    body: JSON.stringify(userId ? { userId } : {}),
  });
}

export async function getLabRepoConfig(): Promise<LabRepoKeyState> {
  return adminFetch<LabRepoKeyState>('/admin/lab-repo/config');
}

export async function saveLabRepoConfig(apiKey: string): Promise<LabRepoKeyState & { message: string }> {
  return adminFetch('/admin/lab-repo/config', {
    method: 'PUT',
    body: JSON.stringify({ apiKey }),
  });
}

export async function getLabProfile(): Promise<LabProfileState> {
  return adminFetch<LabProfileState>('/lab-profile');
}

export async function saveLabProfile(input: {
  labName?: string;
  vatNumber?: string;
  licenseNumber?: string;
  doctorSpecialty?: string;
}): Promise<{ message: string; profile: LabProfileState['profile'] }> {
  return adminFetch('/lab-profile', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function clearLabRepoLock(): Promise<{ message: string }> {
  return adminFetch('/lab-profile/lock', { method: 'DELETE' });
}
