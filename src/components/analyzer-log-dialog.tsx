'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Loader2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  ScrollText,
  Search,
  X,
} from 'lucide-react';
import {
  listMessages,
  PROTOCOL_LABELS,
  formatEndpoint,
  type Analyzer,
  type AnalyzerMessage,
} from '@/lib/analyzers';

const POLL_MS = 2000;

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString('el-GR', { hour12: false });
}

function prettyPayload(payload: string) {
  return payload.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
}

function preview(payload: string) {
  return prettyPayload(payload)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ')
    .slice(0, 140);
}

function isControl(message: AnalyzerMessage) {
  return message.messageType === 'CONTROL';
}

function csvCell(value: unknown) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function downloadCsv(messages: AnalyzerMessage[], code: string) {
  const header = [
    'Χρόνος (ISO)',
    'Κατεύθυνση',
    'Πρωτόκολλο',
    'Τύπος',
    'Control ID',
    'Κατάσταση',
    'Σφάλμα',
    'Payload',
  ];
  const rows = messages.map((message) => [
    message.createdAt,
    message.direction === 'in' ? 'IN' : 'OUT',
    message.protocol,
    message.messageType || '',
    message.controlId || '',
    message.status || '',
    message.error || '',
    message.payload,
  ]);

  // BOM + ';' για σωστή απεικόνιση ελληνικών στο Excel (el-GR locale).
  const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const link = document.createElement('a');
  link.href = url;
  link.download = `analyzer-${code}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function AnalyzerLogDialog({
  analyzer,
  onClose,
}: {
  analyzer: Analyzer;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<AnalyzerMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState<'all' | 'in' | 'out'>('all');
  const [showSignals, setShowSignals] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const mounted = useRef(true);

  const load = useCallback(
    async (background = false) => {
      if (background) setRefreshing(true);
      else setLoading(true);
      try {
        const list = await listMessages(analyzer.id, 200);
        if (!mounted.current) return;
        setMessages(list);
        setError(null);
        setLastUpdated(new Date());
      } catch (err) {
        if (!mounted.current) return;
        setError((err as Error).message || 'Αδυναμία φόρτωσης log.');
      } finally {
        if (!mounted.current) return;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [analyzer.id],
  );

  useEffect(() => {
    mounted.current = true;
    void load(false);
    return () => {
      mounted.current = false;
    };
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => void load(true), POLL_MS);
    return () => clearInterval(timer);
  }, [autoRefresh, load]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return messages.filter((message) => {
      if (!showSignals && isControl(message)) return false;
      if (direction !== 'all' && message.direction !== direction) return false;
      if (!term) return true;
      return (
        (message.messageType || '').toLowerCase().includes(term) ||
        (message.controlId || '').toLowerCase().includes(term) ||
        (message.payload || '').toLowerCase().includes(term)
      );
    });
  }, [messages, direction, query, showSignals]);

  const signalCount = useMemo(
    () => messages.filter((message) => isControl(message)).length,
    [messages],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-8">
      <button
        type="button"
        className="fixed inset-0 bg-ink-950/50 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Κλείσιμο"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="analyzer-log-title"
        className="relative my-auto flex w-full max-w-5xl flex-col rounded-2xl border border-ink-100 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-100 px-6 py-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
              <ScrollText className="h-4 w-4" />
            </span>
            <div>
              <h2 id="analyzer-log-title" className="text-base font-semibold text-ink-900">
                Live log — {analyzer.name}
              </h2>
              <p className="mt-0.5 text-xs text-ink-400">
                {analyzer.code} · {PROTOCOL_LABELS[analyzer.protocol]} ·{' '}
                {formatEndpoint(analyzer)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                autoRefresh
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-ink-50 text-ink-500'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  autoRefresh ? 'animate-pulse bg-emerald-500' : 'bg-ink-300'
                }`}
              />
              {autoRefresh ? 'Live' : 'Παύση'}
            </span>
            <button
              type="button"
              onClick={() => downloadCsv(filtered, analyzer.code)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-100 px-2.5 py-2 text-xs font-semibold text-ink-600 transition hover:bg-ink-50 hover:text-ink-800 disabled:opacity-40"
              title="Λήψη της προβολής σε CSV"
            >
              <Download className="h-4 w-4" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => setAutoRefresh((value) => !value)}
              className="rounded-lg border border-ink-100 p-2 text-ink-500 transition hover:bg-ink-50 hover:text-ink-800"
              title={autoRefresh ? 'Παύση αυτόματης ανανέωσης' : 'Έναρξη αυτόματης ανανέωσης'}
            >
              {autoRefresh ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing}
              className="rounded-lg border border-ink-100 p-2 text-ink-500 transition hover:bg-ink-50 hover:text-ink-800 disabled:opacity-50"
              title="Χειροκίνητη ανανέωση"
            >
              {refreshing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700"
              aria-label="Κλείσιμο"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-6 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-300" />
            <input
              className="admin-input pl-9"
              placeholder="Αναζήτηση σε τύπο, control id ή payload…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex rounded-lg border border-ink-100 p-0.5 text-xs font-semibold">
            {(
              [
                { value: 'all', label: 'Όλα' },
                { value: 'in', label: 'Εισερχόμενα' },
                { value: 'out', label: 'Εξερχόμενα' },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setDirection(option.value)}
                className={`rounded-md px-2.5 py-1.5 transition ${
                  direction === option.value
                    ? 'bg-primary-600 text-white'
                    : 'text-ink-500 hover:bg-ink-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowSignals((value) => !value)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showSignals
                ? 'border-amber-200 bg-amber-50 text-amber-700'
                : 'border-ink-100 text-ink-400 hover:bg-ink-50'
            }`}
            title="Εμφάνιση σημάτων ελέγχου (ENQ / ACK / NAK / EOT / FRAME)"
          >
            <Radio className="h-3.5 w-3.5" />
            Σήματα ({signalCount})
          </button>
          <p className="text-[11px] text-ink-400">
            {lastUpdated
              ? `Ενημερώθηκε ${lastUpdated.toLocaleTimeString('el-GR')}`
              : 'Φόρτωση…'}
            {' · '}
            {filtered.length} από {messages.length}
          </p>
        </div>

        {error && (
          <div className="mx-6 mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="max-h-[60vh] min-h-[240px] overflow-auto px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Φόρτωση μηνυμάτων…
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-sm text-ink-400">
              <ScrollText className="h-6 w-6 text-ink-300" />
              <p>Δεν υπάρχει κίνηση για αυτόν τον αναλυτή.</p>
              <p className="text-xs">
                Μόλις φτάσει ή σταλεί μήνυμα, θα εμφανιστεί εδώ αυτόματα.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {filtered.map((message) => {
                const isOpen = expanded === message.id;
                const inbound = message.direction === 'in';
                const control = isControl(message);

                if (control) {
                  return (
                    <li
                      key={message.id}
                      className="flex items-center gap-3 rounded-xl border border-dashed border-amber-200/80 bg-amber-50/40 px-3 py-2"
                    >
                      <span
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700"
                        title="Σήμα ελέγχου"
                      >
                        <Radio className="h-3.5 w-3.5" />
                      </span>
                      <span className="w-16 shrink-0 font-mono text-[11px] text-ink-400">
                        {formatTime(message.createdAt)}
                      </span>
                      <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                        Σήμα
                      </span>
                      <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-semibold text-ink-700">
                        {message.payload}
                      </span>
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                          inbound
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-primary-50 text-primary-700'
                        }`}
                      >
                        {inbound ? 'IN' : 'OUT'}
                      </span>
                    </li>
                  );
                }

                return (
                  <li
                    key={message.id}
                    className="overflow-hidden rounded-xl border border-ink-100"
                  >
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : message.id)}
                      className="flex w-full items-center gap-3 bg-white px-3 py-2.5 text-left transition hover:bg-ink-50/60"
                    >
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          inbound
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-primary-50 text-primary-600'
                        }`}
                        title={inbound ? 'Εισερχόμενο' : 'Εξερχόμενο'}
                      >
                        {inbound ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="w-16 shrink-0 font-mono text-[11px] text-ink-400">
                        {formatTime(message.createdAt)}
                      </span>
                      <span className="shrink-0 rounded-md bg-ink-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-500">
                        {message.messageType || '—'}
                      </span>
                      {message.controlId && (
                        <span className="hidden shrink-0 font-mono text-[11px] text-ink-400 sm:inline">
                          {message.controlId}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink-500">
                        {preview(message.payload)}
                      </span>
                      <span className="shrink-0 text-[11px] text-ink-300">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-ink-100 bg-ink-950/[0.02] px-3 py-3">
                        <div className="mb-2 flex flex-wrap gap-3 text-[11px] text-ink-400">
                          <span>status: {message.status || '—'}</span>
                          <span>protocol: {message.protocol}</span>
                          <span>mode: {message.mode || '—'}</span>
                          <span>control: {message.controlId || '—'}</span>
                          {message.error && (
                            <span className="text-red-600">error: {message.error}</span>
                          )}
                        </div>
                        <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ink-900 p-3 font-mono text-[11px] leading-relaxed text-ink-100">
                          {prettyPayload(message.payload)}
                        </pre>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
