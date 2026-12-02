'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  Send,
  X,
} from 'lucide-react';
import type { ManagedUser } from '@/lib/users';
import {
  BARCODE_FORMATS,
  clearUserCenter,
  listUserCenters,
  saveUserCenter,
  type UserCenterSettings,
} from '@/lib/reference-centers';

interface Draft {
  senderCode: string;
  password: string;
  documentsCode: string;
  barcodeType: string;
  barcodeWidthMm: string;
  barcodeHeightMm: string;
  barcodeShowText: boolean;
  barcodeCopies: string;
}

function toDraft(center: UserCenterSettings): Draft {
  const o = center.override;
  return {
    senderCode: o.senderCode || '',
    password: '',
    documentsCode: o.documentsCode || '',
    barcodeType: o.barcodeType || '',
    barcodeWidthMm: o.barcodeWidthMm === null ? '' : String(o.barcodeWidthMm),
    barcodeHeightMm: o.barcodeHeightMm === null ? '' : String(o.barcodeHeightMm),
    barcodeShowText: o.barcodeShowText === null ? true : o.barcodeShowText,
    barcodeCopies: o.barcodeCopies === null ? '' : String(o.barcodeCopies),
  };
}

export function ReferenceCentersDialog({
  user,
  onClose,
}: {
  user: ManagedUser;
  onClose: () => void;
}) {
  const [centers, setCenters] = useState<UserCenterSettings[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmClearId, setConfirmClearId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const list = await listUserCenters(user.uid);
      setCenters(list);
      const next: Record<string, Draft> = {};
      for (const center of list) next[center.id] = toDraft(center);
      setDrafts(next);
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Αδυναμία φόρτωσης κέντρων' });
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
      if (event.key === 'Escape' && !busyId) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, busyId]);

  const patchDraft = (centerId: string, patch: Partial<Draft>) => {
    setDrafts(current => ({ ...current, [centerId]: { ...current[centerId], ...patch } }));
  };

  const handleSave = async (center: UserCenterSettings) => {
    const draft = drafts[center.id];
    if (!draft) return;

    setNotice(null);

    if (draft.senderCode && !/^\d{1,4}$/.test(draft.senderCode)) {
      setNotice({ kind: 'error', text: 'Το SENDERCODE πρέπει να είναι έως 4 ψηφία.' });
      return;
    }

    setBusyId(center.id);
    try {
      await saveUserCenter(user.uid, center.id, {
        ...(draft.senderCode !== undefined ? { senderCode: draft.senderCode } : {}),
        ...(draft.password.trim() ? { password: draft.password.trim() } : {}),
        ...(draft.documentsCode !== undefined ? { documentsCode: draft.documentsCode } : {}),
        ...(draft.barcodeType ? { barcodeType: draft.barcodeType } : {}),
        ...(draft.barcodeWidthMm !== '' ? { barcodeWidthMm: Number(draft.barcodeWidthMm) } : {}),
        ...(draft.barcodeHeightMm !== '' ? { barcodeHeightMm: Number(draft.barcodeHeightMm) } : {}),
        barcodeShowText: draft.barcodeShowText,
        ...(draft.barcodeCopies !== '' ? { barcodeCopies: Number(draft.barcodeCopies) } : {}),
      });
      await load();
      setNotice({ kind: 'success', text: `Οι ρυθμίσεις «${center.name}» αποθηκεύτηκαν.` });
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Σφάλμα αποθήκευσης' });
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async (center: UserCenterSettings) => {
    setNotice(null);
    setBusyId(center.id);
    try {
      await clearUserCenter(user.uid, center.id);
      setConfirmClearId(null);
      await load();
      setNotice({
        kind: 'success',
        text: `Η ρύθμιση «${center.name}» καταργήθηκε — ο χρήστης δεν έχει ορισμένο κέντρο.`,
      });
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || 'Αποτυχία κατάργησης' });
    } finally {
      setBusyId(null);
    }
  };

  const busy = busyId !== null;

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
        aria-labelledby="reference-centers-title"
        className="relative my-auto w-full max-w-2xl rounded-2xl border border-ink-100 bg-white p-6 shadow-2xl"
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
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
            <Send className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id="reference-centers-title" className="text-base font-semibold text-ink-900">
              Κέντρα Αναφοράς
            </h2>
            <p className="truncate text-xs text-ink-400">
              {user.displayName || '—'} · {user.email}
            </p>
          </div>
        </div>

        <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[11px] leading-relaxed text-ink-500">
          Οι διευθύνσεις (κλήσεις / αποτελέσματα / οφειλές) και τα credentials σύνδεσης
          (username/password) οφειλών είναι κοινά και ρυθμίζονται στις{' '}
          <strong className="text-ink-700">Ρυθμίσεις</strong>. Εδώ ορίζονται ανά χρήστη το
          SENDERCODE, το PASSWORD (SLIS), ο <strong>κωδικός κέντρου (οφειλών)</strong> και οι
          ρυθμίσεις barcode. Με την <strong>Κατάργηση ρύθμισης</strong> ο χρήστης μένει χωρίς
          ορισμένο κέντρο.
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
            Φόρτωση κέντρων…
          </div>
        ) : centers.length === 0 ? (
          <p className="mt-6 rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-500">
            Δεν υπάρχουν κέντρα αναφοράς.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {centers.map(center => {
              const draft = drafts[center.id] || toDraft(center);
              const isBusy = busyId === center.id;

              return (
                <section key={center.id} className="rounded-xl border border-ink-100 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-ink-900">{center.name}</h3>
                      {center.configured ? (
                        <span className="admin-badge">Ορισμένο για τον χρήστη</span>
                      ) : (
                        <span className="admin-badge-muted">Δεν έχει οριστεί</span>
                      )}
                      {!center.active && <span className="admin-badge-muted">Ανενεργό</span>}
                    </div>

                    {center.configured && (
                      <p className="text-[11px] text-ink-400">
                        Ισχύον: SENDERCODE{' '}
                        <span className="font-mono text-ink-600">
                          {center.effective.senderCode || '—'}
                        </span>{' '}
                        · PASSWORD{' '}
                        {center.effective.hasPassword ? (
                          <span className="font-semibold text-emerald-600">ορίστηκε</span>
                        ) : (
                          '—'
                        )}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`sender-${center.id}`}
                        className="admin-label"
                      >
                        SENDERCODE (4 ψηφία)
                      </label>
                      <input
                        id={`sender-${center.id}`}
                        value={draft.senderCode}
                        onChange={e =>
                          patchDraft(center.id, {
                            senderCode: e.target.value.replace(/\D/g, '').slice(0, 4),
                          })
                        }
                        className="admin-input font-mono"
                        placeholder={center.effective.senderCode || 'π.χ. 0001'}
                        maxLength={4}
                      />
                    </div>

                    <div>
                      <label htmlFor={`pass-${center.id}`} className="admin-label">
                        {center.override.hasPassword ? 'Νέο PASSWORD (προαιρετικό)' : 'PASSWORD (SLIS)'}
                      </label>
                      <input
                        id={`pass-${center.id}`}
                        type="password"
                        value={draft.password}
                        onChange={e => patchDraft(center.id, { password: e.target.value })}
                        className="admin-input font-mono"
                        placeholder="••••••••"
                        autoComplete="new-password"
                      />
                    </div>

                    <div>
                      <label htmlFor={`code-${center.id}`} className="admin-label">
                        Κωδικός κέντρου (οφειλών)
                      </label>
                      <input
                        id={`code-${center.id}`}
                        value={draft.documentsCode}
                        onChange={e => patchDraft(center.id, { documentsCode: e.target.value })}
                        className="admin-input font-mono"
                        placeholder={center.effective.documentsCode || 'π.χ. 2266'}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-4">
                    <div>
                      <label htmlFor={`bc-type-${center.id}`} className="admin-label">
                        Barcode
                      </label>
                      <select
                        id={`bc-type-${center.id}`}
                        value={draft.barcodeType}
                        onChange={e => patchDraft(center.id, { barcodeType: e.target.value })}
                        className="admin-input"
                      >
                        <option value="">(γενικό)</option>
                        {BARCODE_FORMATS.map(format => (
                          <option key={format} value={format}>
                            {format}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`bc-w-${center.id}`} className="admin-label">
                        Πλάτος (mm)
                      </label>
                      <input
                        id={`bc-w-${center.id}`}
                        value={draft.barcodeWidthMm}
                        onChange={e => patchDraft(center.id, { barcodeWidthMm: e.target.value })}
                        className="admin-input"
                        placeholder={String(center.effective.barcodeWidthMm)}
                        inputMode="numeric"
                      />
                    </div>
                    <div>
                      <label htmlFor={`bc-h-${center.id}`} className="admin-label">
                        Ύψος (mm)
                      </label>
                      <input
                        id={`bc-h-${center.id}`}
                        value={draft.barcodeHeightMm}
                        onChange={e => patchDraft(center.id, { barcodeHeightMm: e.target.value })}
                        className="admin-input"
                        placeholder={String(center.effective.barcodeHeightMm)}
                        inputMode="numeric"
                      />
                    </div>
                    <div>
                      <label htmlFor={`bc-c-${center.id}`} className="admin-label">
                        Αντίγραφα
                      </label>
                      <input
                        id={`bc-c-${center.id}`}
                        value={draft.barcodeCopies}
                        onChange={e => patchDraft(center.id, { barcodeCopies: e.target.value })}
                        className="admin-input"
                        placeholder={String(center.effective.barcodeCopies)}
                        inputMode="numeric"
                      />
                    </div>
                  </div>

                  <label className="mt-3 flex items-center gap-2 text-xs text-ink-600">
                    <input
                      type="checkbox"
                      checked={draft.barcodeShowText}
                      onChange={e => patchDraft(center.id, { barcodeShowText: e.target.checked })}
                      className="h-4 w-4 rounded border-ink-300 text-primary-600 focus:ring-primary-500"
                    />
                    Εμφάνιση κειμένου στο barcode
                  </label>

                  {confirmClearId === center.id && (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs leading-relaxed text-amber-800">
                        Κατάργηση της ρύθμισης «{center.name}» για τον χρήστη. Μετά την κατάργηση
                        ο χρήστης <strong>δεν θα έχει ορισμένο κέντρο αναφοράς</strong> και δεν θα
                        μπορεί να στέλνει παραγγελίες ή να συγχρονίζει οφειλές σε αυτό.
                      </p>
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmClearId(null)}
                          disabled={busy}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:bg-white/60 disabled:opacity-60"
                        >
                          Ακύρωση
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleClear(center)}
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" />
                          )}
                          Κατάργηση ρύθμισης
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClearId(center.id)}
                      disabled={busy || !center.configured}
                      className="mr-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:text-ink-300 disabled:hover:bg-transparent"
                      title={
                        center.configured
                          ? 'Κατάργηση της ρύθμισης για τον χρήστη'
                          : 'Δεν υπάρχει ρύθμιση προς κατάργηση'
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Κατάργηση ρύθμισης
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSave(center)}
                      disabled={busy}
                      className="admin-btn-primary !py-2 !text-xs"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      Αποθήκευση
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
