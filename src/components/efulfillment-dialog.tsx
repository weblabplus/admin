'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { ManagedUser } from '@/lib/users';
import {
  deleteEfulfillment,
  EfulfillmentSaveError,
  getEfulfillmentState,
  refreshEfulfillment,
  saveEfulfillmentCredentials,
  type UserEfulfillmentState,
} from '@/lib/efulfillment';

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short' });
}

export function EfulfillmentDialog({
  user,
  onClose,
  onChanged,
}: {
  user: ManagedUser;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [state, setState] = useState<UserEfulfillmentState | null>(null);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const data = await getEfulfillmentState(user.uid);
      setState(data);
      setUsername(data.username || '');
    } catch (err: any) {
      setMessage({ kind: 'error', text: err?.message || 'Αδυναμία φόρτωσης κατάστασης ΗΔΥΚΑ' });
    } finally {
      setLoading(false);
    }
  }, [user.uid]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving && !deleting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving, deleting]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);

    if (!username.trim() || username.trim().length < 2) {
      setMessage({ kind: 'error', text: 'Συμπληρώστε το username του φορέα.' });
      return;
    }
    if (password.length < 4) {
      setMessage({ kind: 'error', text: 'Συμπληρώστε το password του φορέα (min 4 χαρακτήρες).' });
      return;
    }

    setSaving(true);
    try {
      const result = await saveEfulfillmentCredentials(user.uid, {
        username: username.trim(),
        password,
      });

      setPassword('');
      setMessage({ kind: 'success', text: result.message });
      await load();
      onChanged?.();
    } catch (err) {
      if (err instanceof EfulfillmentSaveError) {
        setMessage({
          kind: 'error',
          text: err.saved
            ? `Τα στοιχεία αποθηκεύτηκαν, αλλά η σύνδεση απέτυχε: ${err.message}`
            : err.message,
        });
        if (err.saved) {
          setPassword('');
          await load();
          onChanged?.();
        }
      } else {
        setMessage({ kind: 'error', text: (err as any)?.message || 'Σφάλμα αποθήκευσης' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setMessage(null);
    try {
      const result = await refreshEfulfillment(user.uid);
      setMessage({ kind: 'success', text: result.message });
      await load();
      onChanged?.();
    } catch (err: any) {
      setMessage({ kind: 'error', text: err?.message || 'Αποτυχία ανανέωσης σύνδεσης' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setMessage(null);
    try {
      await deleteEfulfillment(user.uid);
      setPassword('');
      setUsername('');
      setMessage({ kind: 'success', text: 'Τα στοιχεία σύνδεσης ΗΔΥΚΑ διαγράφηκαν.' });
      await load();
      onChanged?.();
    } catch (err: any) {
      setMessage({ kind: 'error', text: err?.message || 'Αποτυχία διαγραφής' });
    } finally {
      setDeleting(false);
    }
  };

  const busy = saving || refreshing || deleting;
  const provider = state?.profile;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-8">
      <button
        type="button"
        className="fixed inset-0 bg-ink-950/50 backdrop-blur-sm"
        onClick={() => (!busy ? onClose() : undefined)}
        aria-label="Κλείσιμο"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="efulfillment-title"
        className="relative my-auto w-full max-w-lg rounded-2xl border border-ink-100 bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700 disabled:opacity-40"
          aria-label="Κλείσιμο"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
            <KeyRound className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="efulfillment-title" className="text-base font-semibold text-ink-900">
              Στοιχεία ΗΔΥΚΑ (e-Prescription)
            </h2>
            <p className="truncate text-xs text-ink-400">
              {user.displayName || '—'} · {user.email}
            </p>
          </div>
        </div>

        {message && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm ${
              message.kind === 'success'
                ? 'border-emerald-100 bg-emerald-50 text-emerald-800'
                : message.kind === 'error'
                  ? 'border-red-100 bg-red-50 text-red-700'
                  : 'border-ink-100 bg-ink-50 text-ink-600'
            }`}
          >
            {message.kind === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : message.kind === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <p className="leading-snug">{message.text}</p>
          </div>
        )}

        {loading ? (
          <div className="mt-6 flex items-center gap-2 rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-500">
            <Loader2 className="h-4 w-4 animate-spin text-primary-600" />
            Φόρτωση κατάστασης…
          </div>
        ) : (
          <>
            {/* Κατάσταση */}
            <div className="mt-4 rounded-xl border border-ink-100 bg-ink-50/60 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
                    state?.hasCredentials
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                      : 'bg-ink-50 text-ink-500 ring-ink-100'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      state?.hasCredentials ? 'bg-emerald-500' : 'bg-ink-300'
                    }`}
                  />
                  {state?.hasCredentials ? 'Συνδεδεμένος φορέας' : 'Χωρίς στοιχεία σύνδεσης'}
                </span>

                {state?.hasCredentials && state.username && (
                  <span className="admin-badge-muted">username: {state.username}</span>
                )}

                {!state?.apiKeyConfigured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-100">
                    <AlertCircle className="h-3 w-3" />
                    Λείπει Api-Key εφαρμογής
                  </span>
                )}
              </div>

              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-400">Endpoint φορέα</dt>
                  <dd className="max-w-[62%] break-words text-right font-medium text-ink-700">
                    {state?.baseUrl || '—'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-400">Τελευταία σύνδεση</dt>
                  <dd className="text-right font-medium text-ink-700">
                    {formatDateTime(state?.lastSyncAt)}
                  </dd>
                </div>
                {state?.hasCredentials && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-ink-400">Ισχύς έως</dt>
                    <dd className="text-right font-medium text-ink-700">
                      {formatDateTime(state?.expiresAt)}{' '}
                      <span className="text-ink-400">({state?.connectionTtlHours}ω όριο φορέα)</span>
                    </dd>
                  </div>
                )}
                {state?.lastError && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-ink-400">Τελευταίο σφάλμα</dt>
                    <dd className="max-w-[62%] break-words text-right font-medium text-red-600">
                      {state.lastError}
                    </dd>
                  </div>
                )}
              </dl>

              {provider && (
                <div className="mt-3 border-t border-ink-100 pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                    Στοιχεία από τον φορέα
                  </p>
                  <dl className="mt-2 space-y-1.5 text-xs">
                    {provider.fullName && (
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-ink-400">Ονοματεπώνυμο</dt>
                        <dd className="text-right font-medium text-ink-700">{provider.fullName}</dd>
                      </div>
                    )}
                    {provider.afm && (
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-ink-400">ΑΦΜ</dt>
                        <dd className="text-right font-medium text-ink-700">{provider.afm}</dd>
                      </div>
                    )}
                    {provider.organizationName && (
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-ink-400">Μονάδα / Φορέας</dt>
                        <dd className="max-w-[62%] break-words text-right font-medium text-ink-700">
                          {provider.organizationName}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}
            </div>

            {/* Φόρμα */}
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label htmlFor="ef-username" className="admin-label">
                  Username φορέα
                </label>
                <input
                  id="ef-username"
                  className="admin-input"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="π.χ. doctor123"
                  autoComplete="off"
                  required
                  minLength={2}
                />
              </div>

              <div>
                <label htmlFor="ef-password" className="admin-label">
                  {state?.hasCredentials ? 'Νέο password (προαιρετικό)' : 'Password φορέα'}
                </label>
                <input
                  id="ef-password"
                  type="password"
                  className="admin-input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required={!state?.hasCredentials}
                  minLength={4}
                />
                <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
                  Αποθηκεύονται κρυπτογραφημένα (AES-256-GCM). Η αποθήκευση δημιουργεί νέα
                  σύνδεση με τον φορέα για τον συγκεκριμένο χρήστη.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {state?.hasCredentials && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleRefresh()}
                      disabled={busy}
                      className="admin-btn-ghost"
                    >
                      {refreshing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Ανανέωση σύνδεσης
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete()}
                      disabled={busy}
                      className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                    >
                      {deleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      Διαγραφή
                    </button>
                  </>
                )}

                <button type="submit" disabled={busy} className="admin-btn-primary">
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Αποθήκευση…
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      {state?.hasCredentials ? 'Αποθήκευση αλλαγών' : 'Αποθήκευση & σύνδεση'}
                    </>
                  )}
                </button>
              </div>
            </form>

            <p className="mt-4 flex items-start gap-1.5 border-t border-ink-50 pt-3 text-[11px] leading-relaxed text-ink-400">
              <Clock className="mt-0.5 h-3 w-3 shrink-0" />
              Ο φορέας επιτρέπει σύνδεση 24 ώρες· γίνεται αυτόματη ανανέωση πριν τη λήξη.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
