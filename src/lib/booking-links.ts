'use client';

import { adminFetch } from '@/lib/api';

const BOOKING_URL = (process.env.NEXT_PUBLIC_BOOKING_URL || '').trim();

/** Πλήρες link online ραντεβού για token: <booking-url>?ref=<token> */
export function buildBookingLink(token?: string | null): string {
  if (!BOOKING_URL) return '';
  if (!token) return BOOKING_URL;
  const separator = BOOKING_URL.includes('?') ? '&' : '?';
  return `${BOOKING_URL}${separator}ref=${encodeURIComponent(token)}`;
}

export function isBookingUrlConfigured(): boolean {
  return Boolean(BOOKING_URL);
}

export function getBookingAppUrl(): string {
  return BOOKING_URL;
}

export async function getUserBookingLink(
  uid: string
): Promise<{ token: string; user: { uid: string; email: string; displayName?: string } }> {
  return adminFetch(`/admin/users/${encodeURIComponent(uid)}/booking-link`);
}

export async function rotateUserBookingLink(
  uid: string
): Promise<{ token: string; message: string }> {
  return adminFetch(`/admin/users/${encodeURIComponent(uid)}/booking-link/rotate`, {
    method: 'POST',
  });
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
