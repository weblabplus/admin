'use client';

import { adminFetch } from '@/lib/api';

export type UserRole = 'admin' | 'doctor' | 'lab_technician';

export interface ManagedUser {
  uid: string;
  id?: string;
  email: string;
  displayName?: string;
  role: UserRole;
  createdAt?: string;
  /** Έχει αποθηκευμένα στοιχεία σύνδεσης ΗΔΥΚΑ */
  hasEfulfillment?: boolean;
  efulfillmentUsername?: string | null;
  efulfillmentLastSyncAt?: string | null;
}

export interface CreateUserInput {
  email: string;
  password: string;
  displayName: string;
  role: UserRole;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Διαχειριστής',
  doctor: 'Γιατρός',
  lab_technician: 'Τεχνικός εργαστηρίου',
};

export const ROLE_OPTIONS: UserRole[] = ['doctor', 'lab_technician', 'admin'];

export async function listUsers(): Promise<ManagedUser[]> {
  const data = await adminFetch<{ users: ManagedUser[] }>('/admin/users');
  return data.users;
}

export async function createUser(input: CreateUserInput): Promise<ManagedUser> {
  const data = await adminFetch<{ user: ManagedUser }>('/admin/users', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function updateUserRole(uid: string, role: UserRole): Promise<void> {
  await adminFetch(`/admin/users/${encodeURIComponent(uid)}/role`, {
    method: 'PUT',
    body: JSON.stringify({ role }),
  });
}

export async function deleteUser(uid: string): Promise<void> {
  await adminFetch(`/admin/users/${encodeURIComponent(uid)}`, { method: 'DELETE' });
}

/** Ο τρέχων admin δεν μπορεί να αλλάξει/διαγράψει τον εαυτό του. */
export function isSelf(user: ManagedUser, current?: { uid?: string; id?: string; email?: string }): boolean {
  if (!current) return false;

  const matchesUid = Boolean(current.uid) && user.uid === current.uid;
  const matchesId = Boolean(current.id) && Boolean(user.id) && user.id === current.id;
  const matchesEmail =
    Boolean(current.email) && user.email.toLowerCase() === current.email!.toLowerCase();

  return matchesUid || matchesId || matchesEmail;
}
