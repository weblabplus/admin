'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FlaskConical,
  Hash,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  getSyncStatus,
  startCatalogSync,
  startLoincSync,
  startParametersSync,
  type SyncStatus,
} from '@/lib/exams';

type Notice = { kind: 'success' | 'error' | 'info'; text: string } | null;

export default function ExamsPage() {
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const [catalogBusy, setCatalogBusy] = useState(false);
  const [loincBusy, setLoincBusy] = useState(false);
  const [paramsBusy, setParamsBusy] = useState(false);

  const prev = useRef({
    initialized: false,
    catalog: false,
    loinc: false,
    params: false,
  });

  const refresh = useCallback(async () => {
    try {
      const data = await getSyncStatus();
      setStatus(data);
      setLoadError(null);

      const before = prev.current;

      if (before.initialized) {
        if (before.catalog && !data.examCatalog.syncing) {
          setCatalogBusy(false);
          setNotice({ kind: 'success', text: 'Ο συγχρονισμός του exam_catalog ολοκληρώθηκε.' });
        }
        if (before.loinc && !data.examLoinc.syncing) {
          setLoincBusy(false);
          setNotice({ kind: 'success', text: 'Ο συγχρονισμός του exam_loinc ολοκληρώθηκε.' });
        }

        const params = data.examParameters;
        if (before.params && params && !params.syncing) {
          setParamsBusy(false);
          if (params.lastError) {
            setNotice({
              kind: 'error',
              text: `Ο συγχρονισμός παραμέτρων απέτυχε: ${params.lastError}`,
            });
          } else {
            setNotice({
              kind: 'success',
              text: `Συγχρονίστηκαν ${params.parameterCount.toLocaleString('el-GR')} παράμετροι για ${params.examCount.toLocaleString('el-GR')} εξετάσεις.`,
            });
          }
        }

        if (data.examCatalog.syncing) {
          setNotice({
            kind: 'info',
            text: `exam_catalog: σελίδα ${data.examCatalog.progress.page}/${data.examCatalog.progress.totalPages} (${data.examCatalog.progress.count.toLocaleString('el-GR')} εγγραφές)`,
          });
        } else if (data.examLoinc.syncing) {
          setNotice({
            kind: 'info',
            text: `exam_loinc: σελίδα ${data.examLoinc.progress.page}/${data.examLoinc.progress.totalPages} (${data.examLoinc.progress.count.toLocaleString('el-GR')} εγγραφές)`,
          });
        } else if (params?.syncing) {
          const phases: Record<string, string> = {
            exams: 'εξετάσεις',
            loinc: 'σχέσεις LOINC',
            write: 'εγγραφή',
          };
          setNotice({
            kind: 'info',
            text: `Παράμετροι (${phases[params.progress.phase] || params.progress.phase}): ${
              params.progress.totalPages > 0
                ? `σελίδα ${params.progress.page}/${params.progress.totalPages} `
                : ''
            }(${params.progress.count.toLocaleString('el-GR')} εγγραφές)`,
          });
        }
      }

      prev.current = {
        initialized: true,
        catalog: data.examCatalog.syncing,
        loinc: data.examLoinc.syncing,
        params: Boolean(data.examParameters?.syncing),
      };
    } catch (err: any) {
      setLoadError(err?.message || 'Αδυναμία φόρτωσης κατάστασης');
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = setInterval(() => void refresh(), 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    if (!notice) return;
    // Τα info (progress) μένουν μέχρι να αλλάξουν· μόνο success/error αυτοκρύβονται.
    if (notice.kind === 'info') return;
    const timer = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(timer);
  }, [notice]);

  const run = async (
    setBusy: (value: boolean) => void,
    action: () => Promise<{ message: string }>,
    errorLabel: string
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await action();
      setNotice({ kind: 'info', text: res.message });
    } catch (err: any) {
      setNotice({ kind: 'error', text: err?.message || errorLabel });
      setBusy(false);
    }
  };

  const params = status?.examParameters;
  const paramsSyncing = paramsBusy || Boolean(params?.syncing);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
            <FlaskConical className="h-4 w-4" />
          </span>
          <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">Εξετάσεις</h1>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-ink-400">
          Διαχείριση Βάσης Δεδομένων: συγχρονισμός καταλόγου εξετάσεων, κωδικών LOINC και
          παραμέτρων (Master Data) από το ΗΔΙΚΑ Lab Data Repository.
        </p>
      </section>

      {loadError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p>{loadError}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-1 font-semibold underline underline-offset-2"
            >
              Δοκιμάστε ξανά
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
            notice.kind === 'success'
              ? 'border-emerald-100 bg-emerald-50 text-emerald-800'
              : notice.kind === 'error'
                ? 'border-red-100 bg-red-50 text-red-700'
                : 'border-primary-100 bg-primary-50 text-primary-800'
          }`}
        >
          {notice.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : notice.kind === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
          )}
          <p className="leading-snug">{notice.text}</p>
        </div>
      )}

      {/* Κατάσταση */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="admin-card p-5">
          <div className="flex items-center gap-2">
            <Hash className="h-4 w-4 text-primary-600" />
            <p className="text-sm font-semibold text-ink-900">exam_catalog</p>
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink-900">
            {status?.examCatalog.loaded ? status.examCatalog.size.toLocaleString('el-GR') : '—'}
          </p>
          <p className="mt-1 text-xs text-ink-400">
            {status?.examCatalog.syncing
              ? `Σε εξέλιξη: σελίδα ${status.examCatalog.progress.page}/${status.examCatalog.progress.totalPages} (${status.examCatalog.progress.count.toLocaleString('el-GR')} εγγραφές)`
              : status?.examCatalog.loaded
                ? 'Φορτωμένο'
                : 'Μη διαθέσιμο'}
          </p>
        </div>

        <div className="admin-card p-5">
          <div className="flex items-center gap-2">
            <Hash className="h-4 w-4 text-amber-600" />
            <p className="text-sm font-semibold text-ink-900">exam_loinc</p>
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink-900">
            {status?.examLoinc.loaded ? status.examLoinc.size.toLocaleString('el-GR') : '—'}
          </p>
          <p className="mt-1 text-xs text-ink-400">
            {status?.examLoinc.syncing
              ? `Σε εξέλιξη: σελίδα ${status.examLoinc.progress.page}/${status.examLoinc.progress.totalPages} (${status.examLoinc.progress.count.toLocaleString('el-GR')} εγγραφές)`
              : status?.examLoinc.loaded
                ? 'Φορτωμένο'
                : 'Μη διαθέσιμο'}
          </p>
        </div>
      </section>

      {/* Συγχρονισμοί */}
      <section className="admin-card divide-y divide-ink-50">
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Συγχρονισμός exam_catalog</p>
            <p className="mt-0.5 text-xs text-ink-400">
              Κατέβασμα όλων των εξετάσεων από το ΗΔΙΚΑ API.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void run(setCatalogBusy, () => startCatalogSync(), 'Σφάλμα συγχρονισμού')}
            disabled={catalogBusy || status?.examCatalog.syncing}
            className="admin-btn-primary shrink-0"
          >
            {catalogBusy || status?.examCatalog.syncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Συγχρονισμός
          </button>
        </div>

        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">Συγχρονισμός exam_loinc</p>
            <p className="mt-0.5 text-xs text-ink-400">
              Κατέβασμα όλων των κωδικών LOINC (100.000+ εγγραφές).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void run(setLoincBusy, () => startLoincSync(), 'Σφάλμα συγχρονισμού')}
            disabled={loincBusy || status?.examLoinc.syncing}
            className="admin-btn-primary shrink-0"
          >
            {loincBusy || status?.examLoinc.syncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Συγχρονισμός
          </button>
        </div>

        <div className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink-900">Παράμετροι εξετάσεων (Master Data)</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-400">
                Συγχρονισμός παραμέτρων κάθε εξέτασης από τις δύο πηγές του ΗΔΙΚΑ Lab Data
                Repository στους πίνακες <code className="font-mono">exam_parameters</code> και{' '}
                <code className="font-mono">exam_catalog</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void run(setParamsBusy, () => startParametersSync(), 'Σφάλμα συγχρονισμού παραμέτρων')
              }
              disabled={paramsSyncing}
              className="admin-btn-primary shrink-0"
            >
              {paramsSyncing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Συγχρονισμός
            </button>
          </div>

          {params && (
            <div className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-ink-50/70 p-3">
                  <p className="text-[11px] text-ink-500">Εξετάσεις με παραμέτρους</p>
                  <p className="mt-1 text-xl font-semibold text-ink-900">
                    {params.examCount.toLocaleString('el-GR')}
                  </p>
                </div>
                <div className="rounded-xl bg-ink-50/70 p-3">
                  <p className="text-[11px] text-ink-500">Παράμετροι (γραμμές)</p>
                  <p className="mt-1 text-xl font-semibold text-ink-900">
                    {params.parameterCount.toLocaleString('el-GR')}
                  </p>
                </div>
                <div className="rounded-xl bg-ink-50/70 p-3">
                  <p className="text-[11px] text-ink-500">Τελευταίος συγχρονισμός</p>
                  <p className="mt-1 text-sm font-semibold text-ink-900">
                    {params.lastSyncedAt
                      ? new Date(params.lastSyncedAt).toLocaleString('el-GR')
                      : '—'}
                  </p>
                </div>
              </div>

              {params.parameterCount === 0 && (
                <p className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Δεν υπάρχουν συγχρονισμένες παράμετροι. Εκτελέστε πρώτα τον συγχρονισμό{' '}
                  <code className="font-mono">exam_catalog</code> και{' '}
                  <code className="font-mono">exam_loinc</code>, και μετά αυτόν εδώ.
                </p>
              )}

              {params.lastResult && (
                <p className="text-xs text-ink-500">
                  Τελευταίο αποτέλεσμα: {params.lastResult.parameters.toLocaleString('el-GR')}{' '}
                  παράμετροι σε {params.lastResult.exams.toLocaleString('el-GR')} εξετάσεις ·{' '}
                  {params.lastResult.fromLoincRelations.toLocaleString('el-GR')} από σχέσεις LOINC
                  {params.lastResult.unmatchedRelations > 0 && (
                    <>
                      {' · '}
                      {params.lastResult.unmatchedRelations.toLocaleString('el-GR')} χωρίς αντιστοίχιση
                    </>
                  )}
                </p>
              )}

              {params.lastError && (
                <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {params.lastError}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-400">
        <Database className="mt-0.5 h-3 w-3 shrink-0" />
        Η κατάσταση ανανεώνεται αυτόματα κάθε 5 δευτερόλεπτα. Οι ενέργειες εκτελούνται
        server-side (admin only).
      </p>
    </div>
  );
}
