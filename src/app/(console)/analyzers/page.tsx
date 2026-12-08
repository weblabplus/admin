'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Copy,
  Loader2,
  Microscope,
  Pencil,
  PlugZap,
  Plus,
  RefreshCw,
  RotateCw,
  ScrollText,
  Search,
  Trash2,
} from 'lucide-react';
import {
  fetchSecurityPolicy,
  formatEndpoint,
  listAnalyzers,
  listProfiles,
  listUnits,
  restartAnalyzer,
  updateAnalyzer,
  MODE_LABELS,
  PROTOCOL_LABELS,
  RUNTIME_LABELS,
  type Analyzer,
  type AnalyzerProfile,
  type AnalyzerProtocol,
  type AnalyzerSecurityPolicy,
  type HealthUnit,
  type RuntimeState,
} from '@/lib/analyzers';
import { AnalyzerDialog } from '@/components/analyzer-dialog';
import { AnalyzerLogDialog } from '@/components/analyzer-log-dialog';
import { DeleteAnalyzerDialog } from '@/components/delete-analyzer-dialog';

const REFRESH_MS = 5000;

const STATE_STYLES: Record<RuntimeState, { chip: string; dot: string }> = {
  connected: { chip: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dot: 'bg-emerald-500' },
  listening: { chip: 'bg-sky-50 text-sky-700 ring-sky-100', dot: 'bg-sky-500' },
  connecting: { chip: 'bg-amber-50 text-amber-700 ring-amber-100', dot: 'bg-amber-500' },
  disconnected: { chip: 'bg-orange-50 text-orange-700 ring-orange-100', dot: 'bg-orange-500' },
  error: { chip: 'bg-red-50 text-red-700 ring-red-100', dot: 'bg-red-500' },
  stopped: { chip: 'bg-ink-50 text-ink-500 ring-ink-100', dot: 'bg-ink-300' },
};

const STATE_ORDER: RuntimeState[] = [
  'connected',
  'listening',
  'connecting',
  'disconnected',
  'error',
  'stopped',
];

type StateFilter = 'all' | 'active' | 'issue' | 'disabled';

function stateOf(analyzer: Analyzer): RuntimeState {
  if (!analyzer.enabled) return 'stopped';
  return analyzer.runtime?.state ?? 'stopped';
}

function relativeTime(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 5) return 'μόλις τώρα';
  if (seconds < 60) return `${seconds}s πριν`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}′ πριν`;
  return `${Math.round(minutes / 60)}h πριν`;
}

export default function AnalyzersPage() {
  const [analyzers, setAnalyzers] = useState<Analyzer[]>([]);
  const [profiles, setProfiles] = useState<AnalyzerProfile[]>([]);
  const [policy, setPolicy] = useState<AnalyzerSecurityPolicy | null>(null);
  const [units, setUnits] = useState<HealthUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [query, setQuery] = useState('');
  const [protocolFilter, setProtocolFilter] = useState<'all' | AnalyzerProtocol>('all');
  const [stateFilter, setStateFilter] = useState<StateFilter>('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Analyzer | null>(null);
  const [logFor, setLogFor] = useState<Analyzer | null>(null);
  const [deleting, setDeleting] = useState<Analyzer | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async (background = false) => {
    if (background) setRefreshing(true);
    else setLoading(true);
    try {
      const [list, profileList, security, unitList] = await Promise.all([
        listAnalyzers(),
        listProfiles(),
        fetchSecurityPolicy().catch(() => ({ allowedIps: [] })),
        listUnits().catch(() => [] as HealthUnit[]),
      ]);
      setAnalyzers(list);
      setProfiles(profileList);
      setPolicy(security);
      setUnits(unitList);
      setLoadError(null);
    } catch (err) {
      setLoadError((err as Error).message || 'Αδυναμία φόρτωσης αναλυτών.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => void load(true), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const counts = useMemo(() => {
    const base = { connected: 0, listening: 0, issues: 0, disabled: 0 };
    for (const analyzer of analyzers) {
      if (!analyzer.enabled) {
        base.disabled += 1;
        continue;
      }
      const state = analyzer.runtime?.state ?? 'stopped';
      if (state === 'connected') base.connected += 1;
      else if (state === 'listening' || state === 'connecting') base.listening += 1;
      else if (state === 'error' || state === 'disconnected') base.issues += 1;
    }
    return base;
  }, [analyzers]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return analyzers
      .filter((analyzer) => {
        if (protocolFilter !== 'all' && analyzer.protocol !== protocolFilter) return false;

        const state = stateOf(analyzer);
        if (stateFilter === 'disabled' && analyzer.enabled) return false;
        if (
          stateFilter === 'active' &&
          (!analyzer.enabled || !['connected', 'listening', 'connecting'].includes(state))
        ) {
          return false;
        }
        if (
          stateFilter === 'issue' &&
          (!analyzer.enabled || !['error', 'disconnected'].includes(state))
        ) {
          return false;
        }

        if (!term) return true;
        return (
          analyzer.name.toLowerCase().includes(term) ||
          analyzer.code.toLowerCase().includes(term) ||
          (analyzer.model || '').toLowerCase().includes(term) ||
          (analyzer.runtime?.peer || '').toLowerCase().includes(term)
        );
      })
      .sort((a, b) => {
        const ai = STATE_ORDER.indexOf(stateOf(a));
        const bi = STATE_ORDER.indexOf(stateOf(b));
        if (ai !== bi) return ai - bi;
        return a.name.localeCompare(b.name, 'el');
      });
  }, [analyzers, query, protocolFilter, stateFilter]);

  const handleToggle = async (analyzer: Analyzer) => {
    setBusyId(analyzer.id);
    try {
      const updated = await updateAnalyzer(analyzer.id, { enabled: !analyzer.enabled });
      setAnalyzers((current) =>
        current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
      );
      setNotice({
        kind: 'success',
        text: updated.enabled
          ? `Ο ${updated.name} ενεργοποιήθηκε.`
          : `Ο ${updated.name} απενεργοποιήθηκε.`,
      });
      void load(true);
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία ενημέρωσης.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRestart = async (analyzer: Analyzer) => {
    setBusyId(analyzer.id);
    try {
      await restartAnalyzer(analyzer.id);
      setNotice({ kind: 'success', text: `Η σύνδεση του ${analyzer.name} επανεκκινήθηκε.` });
      void load(true);
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία επανεκκίνησης.' });
    } finally {
      setBusyId(null);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (analyzer: Analyzer) => {
    setEditing(analyzer);
    setDialogOpen(true);
  };

  /** Endpoint που δηλώνει ο αναλυτής + πηγή (χειροκίνητο / tunnel / τοπικό). */
  const endpointOf = (analyzer: Analyzer) => {
    const endpoint = analyzer.effectiveEndpoint || formatEndpoint(analyzer);
    const source: 'manual' | 'tunnel' | 'local' | 'peer' = analyzer.publicEndpoint?.trim()
      ? 'manual'
      : analyzer.tunnel
        ? 'tunnel'
        : analyzer.mode === 'client'
          ? 'peer'
          : 'local';
    return { endpoint, source };
  };

  const copyEndpoint = async (analyzer: Analyzer) => {
    const { endpoint } = endpointOf(analyzer);
    try {
      await navigator.clipboard.writeText(endpoint);
      setCopiedId(analyzer.id);
      setTimeout(() => setCopiedId((current) => (current === analyzer.id ? null : current)), 1500);
    } catch {
      setNotice({ kind: 'error', text: 'Η αντιγραφή δεν είναι διαθέσιμη σε αυτό το περιβάλλον.' });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
              <Microscope className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">
              Αναλυτές
            </h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-400">
            Διαχείριση συνδέσεων και πρωτοκόλλων (ASTM / HL7) για τα όργανα του εργαστηρίου,
            με ζωντανή εικόνα κατάστασης και κίνησης μηνυμάτων.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing || loading}
            className="admin-btn-ghost"
          >
            {refreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Ανανέωση
          </button>
          <button type="button" onClick={openCreate} className="admin-btn-primary">
            <Plus className="h-4 w-4" />
            Νέος αναλυτής
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { key: 'connected', label: 'Συνδεδεμένοι', value: counts.connected, tone: 'text-emerald-600' },
          { key: 'listening', label: 'Σε αναμονή', value: counts.listening, tone: 'text-sky-600' },
          { key: 'issues', label: 'Προβλήματα', value: counts.issues, tone: 'text-red-600' },
          { key: 'disabled', label: 'Ανενεργοί', value: counts.disabled, tone: 'text-ink-500' },
        ].map((card) => (
          <div key={card.key} className="admin-card px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              {card.label}
            </p>
            <p className={`mt-1 text-2xl font-semibold tracking-tight ${card.tone}`}>
              {loading ? '…' : card.value}
            </p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-300" />
          <input
            className="admin-input pl-9"
            placeholder="Αναζήτηση με όνομα, κωδικό, μοντέλο ή peer…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="admin-input sm:w-48"
          value={protocolFilter}
          onChange={(e) => setProtocolFilter(e.target.value as 'all' | AnalyzerProtocol)}
        >
          <option value="all">Όλα τα πρωτόκολλα</option>
          <option value="ASTM">ASTM E1394</option>
          <option value="HL7">HL7 v2 / MLLP</option>
        </select>
        <select
          className="admin-input sm:w-48"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value as StateFilter)}
        >
          <option value="all">Όλες οι καταστάσεις</option>
          <option value="active">Ενεργοί</option>
          <option value="issue">Προβλήματα</option>
          <option value="disabled">Ανενεργοί</option>
        </select>
      </section>

      {loadError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p>{loadError}</p>
            <button
              type="button"
              onClick={() => void load(false)}
              className="mt-1 font-semibold underline underline-offset-2"
            >
              Δοκιμάστε ξανά
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="admin-card flex items-center justify-center gap-2 py-16 text-sm text-ink-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Φόρτωση αναλυτών…
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-50 text-ink-400">
            <PlugZap className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-800">
              {analyzers.length === 0 ? 'Δεν υπάρχουν αναλυτές' : 'Κανένα αποτέλεσμα'}
            </p>
            <p className="mt-1 text-xs text-ink-400">
              {analyzers.length === 0
                ? 'Προσθέστε τον πρώτο αναλυτή για να ξεκινήσει η σύνδεση ASTM/HL7.'
                : 'Δοκιμάστε διαφορετικά φίλτρα ή όρο αναζήτησης.'}
            </p>
          </div>
          {analyzers.length === 0 && (
            <button type="button" onClick={openCreate} className="admin-btn-primary">
              <Plus className="h-4 w-4" />
              Νέος αναλυτής
            </button>
          )}
        </div>
      ) : (
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/60 text-left text-[10px] uppercase tracking-[0.12em] text-ink-400">
                  <th className="px-4 py-3 font-semibold">Αναλυτής</th>
                  <th className="px-4 py-3 font-semibold">Πρωτόκολλο</th>
                  <th className="px-4 py-3 font-semibold">Σύνδεση</th>
                  <th className="px-4 py-3 font-semibold">Κατάσταση</th>
                  <th className="px-4 py-3 font-semibold">Πρόσβαση (IP)</th>
                  <th className="px-4 py-3 font-semibold">Ενεργός</th>
                  <th className="px-4 py-3 text-right font-semibold">Ενέργειες</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-50">
                {filtered.map((analyzer) => {
                  const state = stateOf(analyzer);
                  const style = STATE_STYLES[state];
                  const runtime = analyzer.runtime;
                  const busy = busyId === analyzer.id;
                  return (
                    <tr key={analyzer.id} className="align-top transition hover:bg-ink-50/40">
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                            <Activity className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-ink-900">{analyzer.name}</p>
                            <p className="font-mono text-[11px] text-ink-400">
                              {analyzer.code}
                              {analyzer.model ? ` · ${analyzer.model}` : ''}
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-400">
                              {analyzer.healthUnitId
                                ? `Μονάδα: ${
                                    units.find((unit) => unit.id === analyzer.healthUnitId)?.name ??
                                    analyzer.healthUnitId
                                  }`
                                : 'Χωρίς μονάδα'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink-700">
                          {PROTOCOL_LABELS[analyzer.protocol]}
                        </p>
                        <p className="text-[11px] text-ink-400">profile: {analyzer.profile}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink-700">{MODE_LABELS[analyzer.mode]}</p>
                        <p className="font-mono text-[11px] text-ink-400">
                          {formatEndpoint(analyzer)}
                        </p>
                        {(() => {
                          const { endpoint, source } = endpointOf(analyzer);
                          const badge = {
                            manual: { label: 'endpoint', cls: 'bg-violet-50 text-violet-700 ring-violet-100' },
                            tunnel: { label: 'ngrok', cls: 'bg-amber-50 text-amber-700 ring-amber-100' },
                            local: { label: 'τοπικό', cls: 'bg-ink-50 text-ink-500 ring-ink-100' },
                            peer: { label: 'peer', cls: 'bg-sky-50 text-sky-700 ring-sky-100' },
                          }[source];
                          return (
                            <div className="mt-1.5 flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                              <span
                                className="max-w-[190px] truncate font-mono text-[11px] font-semibold text-ink-700"
                                title={`Ο αναλυτής συνδέεται στο ${endpoint}`}
                              >
                                {endpoint}
                              </span>
                              <button
                                type="button"
                                onClick={() => void copyEndpoint(analyzer)}
                                className="rounded p-1 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                                title="Αντιγραφή endpoint"
                              >
                                {copiedId === analyzer.id ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${style.chip}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                          {RUNTIME_LABELS[state]}
                        </span>
                        <p className="mt-1 text-[11px] text-ink-400">
                          {runtime?.state === 'connected' && runtime.peer
                            ? `peer ${runtime.peer}`
                            : runtime?.state === 'listening'
                              ? `port ${analyzer.port}`
                              : runtime?.since
                                ? relativeTime(runtime.since)
                                : '—'}
                        </p>
                        {runtime?.lastError && (
                          <p
                            className="mt-0.5 max-w-[220px] truncate text-[11px] text-red-500"
                            title={runtime.lastError}
                          >
                            {runtime.lastError}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {analyzer.allowedIps.length > 0 ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100">
                              {analyzer.allowedIps.length === 1
                                ? analyzer.allowedIps[0]
                                : `${analyzer.allowedIps.length} κανόνες`}
                            </span>
                            <p className="mt-1 max-w-[200px] truncate font-mono text-[11px] text-ink-400" title={analyzer.allowedIps.join(', ')}>
                              {analyzer.allowedIps.join(', ')}
                            </p>
                          </>
                        ) : policy && policy.allowedIps.length > 0 ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-100">
                              Global default
                            </span>
                            <p className="mt-1 text-[11px] text-ink-400">
                              {policy.allowedIps.length} κανόνες
                            </p>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-100">
                            Όλες οι IP
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={analyzer.enabled}
                          onClick={() => void handleToggle(analyzer)}
                          disabled={busy}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            analyzer.enabled ? 'bg-primary-600' : 'bg-ink-200'
                          } ${busy ? 'opacity-60' : ''}`}
                          title={analyzer.enabled ? 'Απενεργοποίηση' : 'Ενεργοποίηση'}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                              analyzer.enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setLogFor(analyzer)}
                            className="rounded-lg p-2 text-ink-500 transition hover:bg-primary-50 hover:text-primary-700"
                            title="Live log"
                          >
                            <ScrollText className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(analyzer)}
                            className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-800"
                            title="Επεξεργασία"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRestart(analyzer)}
                            disabled={busy || !analyzer.enabled}
                            className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-800 disabled:cursor-not-allowed disabled:opacity-40"
                            title="Επανεκκίνηση σύνδεσης"
                          >
                            {busy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RotateCw className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(analyzer)}
                            className="rounded-lg p-2 text-ink-500 transition hover:bg-red-50 hover:text-red-600"
                            title="Διαγραφή"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-[11px] text-ink-400">
        Η κατάσταση ανανεώνεται αυτόματα κάθε {REFRESH_MS / 1000}s. Οι αλλαγές σε
        πρωτόκολλο/mode/host/port εφαρμόζονται άμεσα με επανεκκίνηση της σύνδεσης.
        {' '}
        {policy && policy.allowedIps.length > 0
          ? `Global allow-list: ${policy.allowedIps.join(', ')} (ισχύει όταν ο αναλυτής δεν έχει δική του λίστα).`
          : 'Δεν υπάρχει global allow-list — ορίστε IP ανά αναλυτή για περιορισμό πρόσβασης.'}
      </p>

      {notice && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
            notice.kind === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {notice.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {notice.text}
        </div>
      )}

      {dialogOpen && (
        <AnalyzerDialog
          analyzer={editing}
          profiles={profiles}
          units={units}
          onClose={() => setDialogOpen(false)}
          onSaved={(saved) => {
            setDialogOpen(false);
            setEditing(null);
            setNotice({
              kind: 'success',
              text: editing ? `Ο ${saved.name} ενημερώθηκε.` : `Ο ${saved.name} δημιουργήθηκε.`,
            });
            void load(true);
          }}
        />
      )}

      {logFor && <AnalyzerLogDialog analyzer={logFor} onClose={() => setLogFor(null)} />}

      {deleting && (
        <DeleteAnalyzerDialog
          analyzer={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setNotice({ kind: 'success', text: `Ο ${deleting.name} διαγράφηκε.` });
            setDeleting(null);
            void load(true);
          }}
        />
      )}
    </div>
  );
}
