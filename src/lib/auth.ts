'use client';

/**
 * Admin authentication client.
 *
 * Είναι εντελώς ξεχωριστό από το `frontend`:
 * - δικό του storage namespace (medisend.admin.*)
 * - δικό του endpoint (/auth/admin/login) που δέχεται ΜΟΝΟ ρόλο admin
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const TOKEN_KEY = 'medisend.admin.token';
const USER_KEY = 'medisend.admin.user';

export interface AdminUser {
  uid: string;
  id?: string;
  email: string;
  displayName?: string;
  role: 'admin';
  createdAt?: string;
}

type AdminAuthListener = (user: AdminUser | null) => void;

const listeners = new Set<AdminAuthListener>();

function notify(user: AdminUser | null) {
  listeners.forEach(listener => listener(user));
}

export function readStoredAdmin(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminUser;
    return parsed?.role === 'admin' ? parsed : null;
  } catch {
    return null;
  }
}

function persist(user: AdminUser | null, token: string | null) {
  if (typeof window === 'undefined') return;

  if (user && token) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  notify(user);
}

export class AdminAuthError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'AdminAuthError';
    this.code = code;
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;

  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AdminAuthError('Δεν είναι δυνατή η σύνδεση με το API.', 'NETWORK_ERROR');
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new AdminAuthError(
      data.error || data.message || `HTTP ${res.status}`,
      data.code || 'LOGIN_ERROR'
    );
  }

  return data as T;
}

export async function adminLogin(email: string, password: string): Promise<AdminUser> {
  const data = await post<{ user: AdminUser; token: string }>('/auth/admin/login', {
    email,
    password,
  });

  if (!data.token) {
    throw new AdminAuthError('Το API δεν επέστρεψε session token.', 'TOKEN_MISSING');
  }

  const user: AdminUser = { ...data.user, role: 'admin' };
  persist(user, data.token);
  return user;
}

export async function adminLogout(): Promise<void> {
  const token = getAdminTokenSync();
  persist(null, null);

  if (token) {
    await fetch(`${API_BASE}/better-auth/sign-out`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  }
}

export function getAdminTokenSync(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getAdminToken(): string | null {
  return getAdminTokenSync();
}

export function getStoredAdminUser(): AdminUser | null {
  return readStoredAdmin();
}

/** Εγγραφή listener — καλείται άμεσα με τον αποθηκευμένο διαχειριστή. */
export function onAdminAuthChange(callback: AdminAuthListener): () => void {
  listeners.add(callback);
  callback(readStoredAdmin());

  const onStorage = (event: StorageEvent) => {
    if (event.key === TOKEN_KEY || event.key === USER_KEY) {
      callback(readStoredAdmin());
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }

  return () => {
    listeners.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

/** Ενημέρωση του cached διαχειριστή (π.χ. μετά από /auth/admin/me). */
export function updateStoredAdmin(user: AdminUser): void {
  const token = getAdminTokenSync();
  if (!token) return;

  const current = readStoredAdmin();
  const unchanged =
    current &&
    current.uid === user.uid &&
    current.email === user.email &&
    current.role === user.role &&
    (current.displayName || '') === (user.displayName || '');

  if (unchanged) return;

  persist(user, token);
}

/** Καθαρισμός session χωρίς κλήση στο API (π.χ. όταν το token έληξε). */
export function clearAdminSession(): void {
  persist(null, null);
}

export { API_BASE as ADMIN_API_BASE };
