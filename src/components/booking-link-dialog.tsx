'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import type { ManagedUser } from '@/lib/users';
import {
  buildBookingLink,
  copyToClipboard,
  getUserBookingLink,
  isBookingUrlConfigured,
  rotateUserBookingLink,
} from '@/lib/booking-links';

export function BookingLinkDialog({
  user,
  onClose,
}: {
  user: ManagedUser;
  onClose: () => void;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const data = await getUserBookingLink(user.uid);
      setToken(data.token);
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Αδυναμία φόρτωσης link' });
    } finally {
      setLoading(false);
    }
  }, [user.uid]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !rotating) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, rotating]);

  const link = token ? buildBookingLink(token) : '';

  const handleCopy = async () => {
    const ok = await copyToClipboard(link);
    setNotice(
      ok
        ? { kind: 'success', text: 'Το link αντιγράφηκε.' }
        : { kind: 'error', text: 'Η αντιγραφή απέτυχε — επιλέξτε το link χειροκίνητα.' }
    );
  };

  const handleRotate = async () => {
    setNotice(null);
    setRotating(true);
    try {
      const res = await rotateUserBookingLink(user.uid);
      setToken(res.token);
      setConfirmRotate(false);
      setNotice({ kind: 'success', text: res.message });
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Αποτυχία ανανέωσης link' });
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-8">
      <button
        type="button"
        className="fixed inset-0 bg-ink-950/50 backdrop-blur-sm"
        onClick={() => (!rotating ? onClose() : undefined)}
        aria-label="Κλείσιμο"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-link-title"
        className="relative my-auto w-full max-w-lg rounded-2xl border border-ink-100 bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={rotating}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700 disabled:opacity-40"
          aria-label="Κλείσιμο"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
            <Link2 className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="booking-link-title" className="text-base font-semibold text-ink-900">
              Σύνδεσμος online ραντεβού
            </h2>
            <p className="truncate text-xs text-ink-400">
              {user.displayName || '—'} · {user.email}
            </p>
          </div>
        </div>

        <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[11px] leading-relaxed text-ink-500">
          Μοιράστε το link στους ασθενείς. Κάθε ραντεβού που κλείνεται από αυτό καταχωρείται στο
          ημερολόγιο <strong className="text-ink-700">αυτού του χρήστη</strong> κατά τον
          συγχρονισμό.
        </p>

        {notice && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm ${
              notice.kind === 'success'
                ? 'border-emerald-100 bg-emerald-50 text-emerald-800'
                : 'border-red-100 bg-red-50 text-red-700'
            }`}
          >
            {notice.kind === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <p className="leading-snug">{notice.text}</p>
          </div>
        )}

        {loading ? (
          <div className="mt-6 flex items-center gap-2 rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-500">
            <Loader2 className="h-4 w-4 animate-spin text-primary-600" />
            Φόρτωση link…
          </div>
        ) : !isBookingUrlConfigured() ? (
          <p className="mt-4 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Δεν έχει οριστεί <code className="font-mono">NEXT_PUBLIC_BOOKING_URL</code> στο
            περιβάλλον του admin console.
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded-lg border border-ink-200 bg-ink-50 px-3 py-2 text-xs font-mono">
                {link || '—'}
              </code>
              <button type="button" onClick={() => void handleCopy()} className="admin-btn-ghost">
                <Copy className="h-4 w-4" />
                Αντιγραφή
              </button>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary-700 transition hover:bg-primary-100"
              >
                <ExternalLink className="h-4 w-4" />
                Άνοιγμα
              </a>
            </div>

            {confirmRotate ? (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs leading-relaxed text-amber-800">
                  Η ανανέωση δημιουργεί νέο link — <strong>το παλιό θα πάψει να ισχύει</strong> για
                  τους ασθενείς.
                </p>
                <div className="mt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRotate(false)}
                    disabled={rotating}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:bg-white/60 disabled:opacity-60"
                  >
                    Ακύρωση
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRotate()}
                    disabled={rotating}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
                  >
                    {rotating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Ανανέωση link
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmRotate(true)}
                  disabled={rotating}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-50 disabled:opacity-60"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Ανανέωση link
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
