'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, UserPlus, X } from 'lucide-react';
import { createUser, ROLE_LABELS, ROLE_OPTIONS, type ManagedUser, type UserRole } from '@/lib/users';

export function CreateUserDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (user: ManagedUser) => void;
}) {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('doctor');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const user = await createUser({
        email: email.trim(),
        password,
        displayName: displayName.trim(),
        role,
      });
      onCreated(user);
    } catch (err: any) {
      setError(err?.message || 'Σφάλμα δημιουργίας χρήστη');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8">
      <button
        type="button"
        className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Κλείσιμο"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-title"
        className="relative w-full max-w-md rounded-2xl border border-ink-100 bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700"
          aria-label="Κλείσιμο"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <UserPlus className="h-4 w-4" />
          </span>
          <div>
            <h2 id="create-user-title" className="text-base font-semibold text-ink-900">
              Νέος χρήστης
            </h2>
            <p className="text-xs text-ink-400">Δημιουργία λογαριασμού από διαχειριστή</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <p className="text-sm leading-snug text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-name" className="admin-label">
              Ονοματεπώνυμο
            </label>
            <input
              id="new-name"
              className="admin-input"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="π.χ. Μαρία Παπαδοπούλου"
              required
              maxLength={120}
            />
          </div>

          <div>
            <label htmlFor="new-email" className="admin-label">
              Email
            </label>
            <input
              id="new-email"
              type="email"
              className="admin-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="user@example.com"
              autoComplete="off"
              required
            />
          </div>

          <div>
            <label htmlFor="new-password" className="admin-label">
              Προσωρινός κωδικός
            </label>
            <input
              id="new-password"
              type="password"
              className="admin-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Τουλάχιστον 8 χαρακτήρες"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <p className="mt-1 text-[11px] text-ink-400">
              Ο χρήστης θα συνδεθεί με αυτόν τον κωδικό — ζητήστε του να τον αλλάξει.
            </p>
          </div>

          <div>
            <label htmlFor="new-role" className="admin-label">
              Ρόλος
            </label>
            <select
              id="new-role"
              className="admin-input"
              value={role}
              onChange={e => setRole(e.target.value as UserRole)}
            >
              {ROLE_OPTIONS.map(option => (
                <option key={option} value={option}>
                  {ROLE_LABELS[option]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="admin-btn-ghost"
              disabled={submitting}
            >
              Ακύρωση
            </button>
            <button type="submit" className="admin-btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Δημιουργία…
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Δημιουργία χρήστη
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
