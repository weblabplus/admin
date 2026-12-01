'use client';

import { ADMIN_API_BASE, getAdminTokenSync } from '@/lib/auth';

export interface ApiHealth {
  status: string;
  version?: string;
  config?: {
    nodeEnv?: string;
    dataDir?: string;
  };
}

/** Απλό health check του API — χρησιμοποιείται στην κατάσταση συστήματος. */
export async function fetchApiHealth(): Promise<ApiHealth> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(`${ADMIN_API_BASE}/health`, {
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as ApiHealth;
  } finally {
    clearTimeout(timeout);
  }
}

/** Fetch με bearer token για τα μελλοντικά admin endpoints. */
export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAdminTokenSync();
  const res = await fetch(`${ADMIN_API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }

  return data as T;
}
