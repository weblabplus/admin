'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Beaker,
  CheckCircle2,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Unlock,
  X,
} from 'lucide-react';
import type { ManagedUser } from '@/lib/users';
import {
  clearUserLabProfile,
  getUserLabProfile,
  saveUserLabProfile,
  type UserLabProfileState,
} from '@/lib/provider-settings';
import { clearLabRepoLock } from '@/lib/provider-settings';

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short' });
}

function remaining(unlockAt: string, now: number): string {
  const ms = Math.max(0, new Date(unlockAt).getTime() - now);
  if (ms <= 0) return '0:00';
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function LabProfileDialog({
  user,
  onClose,
  onChanged,
}: {
  user: ManagedUser;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [state, setState] = useState<UserLabProfileState | null>(null);
  const [loading, setLoading] = useState(true);
  const [labName, setLabName] = useState('');
  const [labVat, setLabVat] = useState('');
  const [labLicense, setLabLicense] = useState('');
  const [labSpecialty, setLabSpecialty] = useState('');
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );
  const [nowTick, setNowTick] = useState(Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const data = await getUserLabProfile(user.uid);
      setState(data);
      setLabName(data.profile?.labName || '');
      setLabVat(data.profile?.vatNumber || '');
      setLabLicense(data.profile?.licenseNumber || '');
      setLabSpecialty(data.profile?.doctorSpecialty || '');
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Αδυναμία φόρτωσης στοιχείων εργαστηρίου' });
    } finally {
      setLoading(false);
    }
  }, [user.uid]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!state?.lock) return;
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [state?.lock]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving && !clearing) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving, clearing]);

  const lockActive = useMemo(() => {
    if (!state?.lock) return false;
    return new Date(state.lock.unlockAt).getTime() > nowTick;
  }, [state, nowTick]);

  const busy = saving || clearing || unlocking;

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);

    if (!labName.trim() && !labVat.trim() && !labLicense.trim()) {
      setNotice({
        kind: 'error',
        text: 'Συμπληρώστε τουλάχιστον επωνυμία, ΑΦΜ ή κωδικό εγκατάστασης ΕΟΠΥΥ.',
      });
      return;
    }

    setSaving(true);
    try {
      await saveUserLabProfile(user.uid, {
        labName: labName.trim(),
        vatNumber: labVat.trim(),
        licenseNumber: labLicense.trim(),
        doctorSpecialty: labSpecialty.trim(),
      });
      await load();
      setNotice({ kind: 'success', text: 'Τα στοιχεία εργαστηρίου αποθηκεύτηκαν.' });
      onChanged?.();
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Σφάλμα αποθήκευσης' });
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setNotice(null);
    setClearing(true);
    try {
      await clearUserLabProfile(user.uid);
      await load();
      setLabName('');
      setLabVat('');
      setLabLicense('');
      setLabSpecialty('');
      setNotice({
        kind: 'success',
        text: 'Καθαρίστηκαν — χρησιμοποιούνται μόνο τα στοιχεία του φορέα.',
      });
      onChanged?.();
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Αποτυχία καθαρισμού' });
    } finally {
      setClearing(false);
    }
  };

  const handleUnlock = async () => {
    setNotice(null);
    setUnlocking(true);
    try {
      await clearLabRepoLock();
      await load();
      setNotice({ kind: 'success', text: 'Το κλείδωμα του φορέα αφαιρέθηκε.' });
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Αποτυχία άρσης κλειδώματος' });
    } finally {
      setUnlocking(false);
    }
  };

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
        aria-labelledby="lab-profile-title"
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
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
            <Beaker className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="lab-profile-title" className="text-base font-semibold text-ink-900">
              Στοιχεία Εργαστηρίου
            </h2>
            <p className="truncate text-xs text-ink-400">
              {user.displayName || '—'} · {user.email}
            </p>
          </div>
        </div>

        {notice && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm ${
              notice.kind === 'success'
                ? 'border-emerald-100 bg-emerald-50 text-emerald-800'
                : notice.kind === 'error'
                  ? 'border-red-100 bg-red-50 text-red-700'
                  : 'border-ink-100 bg-ink-50 text-ink-600'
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
            Φόρτωση στοιχείων…
          </div>
        ) : (
          <>
            {lockActive && state?.lock && (
              <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3">
                <div className="flex items-start gap-2">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div className="flex-1">
                    <p className="text-xs leading-relaxed text-red-700">
                      Κλειδωμένος στο Lab Data Repository — απομένουν{' '}
                      <strong className="font-mono">{remaining(state.lock.unlockAt, nowTick)}</strong>{' '}
                      (έως {formatDateTime(state.lock.unlockAt)})
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleUnlock()}
                      disabled={busy}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200 transition hover:bg-red-100 disabled:opacity-60"
                    >
                      {unlocking ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5" />
                      )}
                      Άρση κλειδώματος
                    </button>
                  </div>
                </div>
              </div>
            )}

            <dl className="mt-4 rounded-xl bg-ink-50/70 p-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-500">Από τον φορέα</dt>
                <dd className="text-right font-medium text-ink-800">
                  {(state?.identity?.labName || '—') +
                    ' · ΑΦΜ ' +
                    (state?.identity?.vatNumber || '—')}
                </dd>
              </div>
              {(state?.identity?.examCenterId || state?.identity?.userUnitId) && (
                <div className="mt-1.5 flex items-start justify-between gap-3">
                  <dt className="text-ink-500">Κωδικοί μονάδας</dt>
                  <dd className="max-w-[62%] break-words text-right font-mono text-ink-700">
                    {[
                      state?.identity?.examCenterId ? `examCenterId: ${state.identity.examCenterId}` : null,
                      state?.identity?.userUnitId ? `userUnitId: ${state.identity.userUnitId}` : null,
                      state?.identity?.healthCareUnitId
                        ? `healthCareUnitId: ${state.identity.healthCareUnitId}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </dd>
                </div>
              )}
            </dl>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label htmlFor="user-lab-name" className="admin-label">
                  Επωνυμία εργαστηρίου
                </label>
                <input
                  id="user-lab-name"
                  className="admin-input"
                  value={labName}
                  onChange={e => setLabName(e.target.value)}
                  placeholder={state?.identity?.labName || 'π.χ. ΔΙΑΓΝΩΣΤΙΚΟ ΕΡΓΑΣΤΗΡΙΟ'}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="user-lab-vat" className="admin-label">
                    ΑΦΜ
                  </label>
                  <input
                    id="user-lab-vat"
                    className="admin-input font-mono"
                    value={labVat}
                    onChange={e => setLabVat(e.target.value.replace(/\D/g, '').slice(0, 9))}
                    placeholder={state?.identity?.vatNumber || '9 ψηφία'}
                    maxLength={9}
                  />
                </div>
                <div>
                  <label htmlFor="user-lab-license" className="admin-label">
                    Κωδικός ΕΟΠΥΥ
                  </label>
                  <input
                    id="user-lab-license"
                    className="admin-input font-mono"
                    value={labLicense}
                    onChange={e => setLabLicense(e.target.value)}
                    placeholder="π.χ. 120-A"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="user-lab-specialty" className="admin-label">
                  Ειδικότητα ιατρού (εφεδρική)
                </label>
                <input
                  id="user-lab-specialty"
                  className="admin-input"
                  value={labSpecialty}
                  onChange={e => setLabSpecialty(e.target.value)}
                  placeholder="π.χ. ΒΙΟΠΑΘΟΛΟΓΟΣ"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {(state?.profile || labName || labVat || labLicense) && (
                  <button
                    type="button"
                    onClick={() => void handleClear()}
                    disabled={busy}
                    className="admin-btn-ghost"
                  >
                    {clearing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RotateCcw className="h-4 w-4" />
                    )}
                    Καθαρισμός
                  </button>
                )}
                <button type="submit" disabled={busy} className="admin-btn-primary">
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Αποθήκευση…
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Αποθήκευση
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
