'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import type { ManagedUser } from '@/lib/users';

export function DeleteUserDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: ManagedUser;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const handleConfirm = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm();
    } catch (err: any) {
      setError(err?.message || 'Σφάλμα διαγραφής χρήστη');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
      <button
        type="button"
        className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm"
        onClick={submitting ? undefined : onClose}
        aria-label="Κλείσιμο"
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        className="relative w-full max-w-sm rounded-2xl border border-ink-100 bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700 disabled:opacity-40"
          aria-label="Κλείσιμο"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-100">
          <AlertTriangle className="h-5 w-5" />
        </span>

        <h2 id="delete-user-title" className="mt-4 text-base font-semibold text-ink-900">
          Διαγραφή χρήστη
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-500">
          Θα διαγραφεί οριστικά ο λογαριασμός{' '}
          <span className="font-semibold text-ink-800">{user.displayName || user.email}</span>{' '}
          (<span className="text-ink-600">{user.email}</span>). Η ενέργεια δεν αναιρείται.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="admin-btn-ghost" disabled={submitting}>
            Ακύρωση
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Διαγραφή…
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                Οριστική διαγραφή
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
