'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Plug, RefreshCw } from 'lucide-react';
import {
  fetchIntegrations,
  GROUP_ORDER,
  STATUS_LABELS,
  type IntegrationCheck,
  type IntegrationStatus,
} from '@/lib/integrations';
import { IntegrationCard, STATUS_STYLES } from '@/components/integration-card';

const STATUS_ORDER: IntegrationStatus[] = ['ok', 'degraded', 'error', 'not_configured'];

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<IntegrationCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const results = await fetchIntegrations(refresh);
      setIntegrations(results);
      setCheckedAt(new Date());
    } catch (err: any) {
      setError(err?.message || 'Αδυναμία φόρτωσης ενοποιήσεων');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const counts = useMemo(() => {
    const base: Record<IntegrationStatus, number> = {
      ok: 0,
      degraded: 0,
      error: 0,
      not_configured: 0,
    };
    for (const item of integrations) base[item.status] += 1;
    return base;
  }, [integrations]);

  const grouped = useMemo(() => {
    const map = new Map<string, IntegrationCheck[]>();
    for (const item of integrations) {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    }

    return [...map.entries()].sort(
      (a, b) => GROUP_ORDER.indexOf(a[0]) - GROUP_ORDER.indexOf(b[0])
    );
  }, [integrations]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Επικεφαλίδα */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
              <Plug className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">
              Ενοποιήσεις
            </h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-400">
                Έλεγχος διαπιστευτηρίων και διαθεσιμότητας των εφαρμογών και των εξωτερικών
                υπηρεσιών, μαζί με μετρικές και υπόλοιπα χρήσης που εκθέτει ο κάθε πάροχος.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load(true)}
          disabled={refreshing || loading}
          className="admin-btn-primary shrink-0"
        >
          {refreshing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Έλεγχος…
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              Έλεγχος όλων
            </>
          )}
        </button>
      </section>

      {/* Σύνοψη */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATUS_ORDER.map(status => (
          <div key={status} className="admin-card flex items-center justify-between px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                {STATUS_LABELS[status]}
              </p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">
                {loading ? '…' : counts[status]}
              </p>
            </div>
            <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLES[status].dot}`} />
          </div>
        ))}
      </section>

      <p className="text-[11px] text-ink-400" aria-live="polite">
        {checkedAt
          ? `Τελευταίος έλεγχος: ${checkedAt.toLocaleTimeString('el-GR')}`
          : 'Εκκρεμεί έλεγχος'}
        {' · '}Τα αποτελέσματα αποθηκεύονται για 20 δευτερόλεπτα.
      </p>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void load(true)}
              className="mt-1 font-semibold underline underline-offset-2"
            >
              Δοκιμάστε ξανά
            </button>
          </div>
        </div>
      )}

      {loading && (
        <section className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={`skeleton-${index}`} className="admin-card p-5">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 animate-pulse rounded-xl bg-ink-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-36 animate-pulse rounded bg-ink-100" />
                  <div className="h-2.5 w-56 animate-pulse rounded bg-ink-50" />
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-2.5 w-full animate-pulse rounded bg-ink-50" />
                <div className="h-2.5 w-4/5 animate-pulse rounded bg-ink-50" />
              </div>
            </div>
          ))}
        </section>
      )}

      {!loading &&
        grouped.map(([group, items]) => (
          <section key={group} className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-500">
                {group}
              </h2>
              <span className="admin-badge-muted">{items.length}</span>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {items.map(item => (
                <IntegrationCard key={item.id} integration={item} />
              ))}
            </div>
          </section>
        ))}

      {!loading && !error && integrations.length > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-ink-50 px-4 py-3 text-[11px] leading-relaxed text-ink-500">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
          Οι έλεγχοι εκτελούνται server-side και δεν εκθέτουν ποτέ μυστικά στο browser — μόνο
          masked ενδείξεις. Για ενοποιήσεις που δεν παρέχουν API χρήσης, εμφανίζεται σχετική
          ένδειξη αντί για ψευδές υπόλοιπο.
        </p>
      )}
    </div>
  );
}
