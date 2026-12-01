'use client';

import { adminFetch } from '@/lib/api';
import { ADMIN_API_BASE, getAdminTokenSync } from '@/lib/auth';

export interface EfulfillmentProviderProfile {
  fullName?: string | null;
  amka?: string | null;
  afm?: string | null;
  organizationName?: string | null;
  practitionerId?: string | null;
  isExamCenter?: boolean | null;
  canExecuteExam?: boolean | null;
  canAddExamResults?: boolean | null;
}

export interface UserEfulfillmentState {
  user: {
    uid: string;
    id?: string;
    email: string;
    displayName?: string;
    role: string;
  };
  apiKeyConfigured: boolean;
  baseUrl: string;
  hasCredentials: boolean;
  username: string | null;
  lastSyncAt: string | null;
  lastAttemptAt: string | null;
  lastError: string | null;
  expiresAt: string | null;
  connectionTtlHours: number;
  profile: EfulfillmentProviderProfile | null;
}

export interface SaveEfulfillmentResult {
  message: string;
  saved: boolean;
  username: string;
  hasCredentials: boolean;
  lastSyncAt?: string;
  expiresAt?: string;
  lastError?: string | null;
  profile?: EfulfillmentProviderProfile | null;
}

export class EfulfillmentSaveError extends Error {
  saved: boolean;
  code?: string;

  constructor(message: string, options: { saved?: boolean; code?: string } = {}) {
    super(message);
    this.name = 'EfulfillmentSaveError';
    this.saved = Boolean(options.saved);
    this.code = options.code;
  }
}

export async function getEfulfillmentState(uid: string): Promise<UserEfulfillmentState> {
  return adminFetch<UserEfulfillmentState>(
    `/admin/users/${encodeURIComponent(uid)}/efulfillment`
  );
}

export async function saveEfulfillmentCredentials(
  uid: string,
  input: { username: string; password: string }
): Promise<SaveEfulfillmentResult> {
  const token = getAdminTokenSync();

  const res = await fetch(
    `${ADMIN_API_BASE}/admin/users/${encodeURIComponent(uid)}/efulfillment`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(input),
    }
  );

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new EfulfillmentSaveError(data.error || data.message || `HTTP ${res.status}`, {
      saved: Boolean(data.saved),
      code: data.code,
    });
  }

  return data as SaveEfulfillmentResult;
}

export async function refreshEfulfillment(uid: string): Promise<{
  message: string;
  lastSyncAt: string;
  expiresAt: string;
}> {
  return adminFetch(`/admin/users/${encodeURIComponent(uid)}/efulfillment/refresh`, {
    method: 'POST',
  });
}

export async function deleteEfulfillment(uid: string): Promise<void> {
  await adminFetch(`/admin/users/${encodeURIComponent(uid)}/efulfillment`, {
    method: 'DELETE',
  });
}
