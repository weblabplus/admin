'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, RefreshCw, ServerOff, ShieldCheck } from 'lucide-react';
import { fetchApiHealth, type ApiHealth } from '@/lib/api';

type Status = 'loading' | 'online' | 'offline';

export function SystemStatus() {
  const [status, setStatus] = useState<Status>('loading');
  const [health, setHealth] = useState<ApiHealth | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const check = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await fetchApiHealth();
      setHealth(data);
      setStatus('online');
    } catch {
      setHealth(null);
      setStatus('offline');
    } finally {
      setCheckedAt(new Date());
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  const dotClass =
    status === 'online'
      ? 'bg-emerald-500'
      : status === 'offline'
        ? 'bg-red-500'
        : 'bg-amber-400';

  return (
    <div className="admin-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-ink-400" />
          <h2 className="text-sm font-semibold text-ink-900">Κατάσταση συστήματος</h2>
        </div>
        <button
          type="button"
          onClick={() => void check()}
          className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700"
          title="Νέος έλεγχος"
          aria-label="Νέος έλεγχος"
        >
          <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <ul className="mt-4 space-y-3 text-sm">
        <li className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-ink-500">
            <span className={`h-2 w-2 rounded-full ${dotClass}`} />
            API
          </span>
          <span className="font-medium text-ink-800">
            {status === 'loading' ? 'Έλεγχος…' : status === 'online' ? 'Σε λειτουργία' : 'Μη διαθέσιμο'}
          </span>
        </li>

        <li className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-ink-500">
            <ShieldCheck className="h-4 w-4 text-ink-300" />
            Session
          </span>
          <span className="font-medium text-ink-800">Admin</span>
        </li>

        <li className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-ink-500">
            <CheckCircle2 className="h-4 w-4 text-ink-300" />
            Έκδοση
          </span>
          <span className="font-medium text-ink-800">
            {health?.version ? `v${health.version}` : '—'}
          </span>
        </li>

        <li className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-ink-500">
            <ServerOff className="h-4 w-4 text-ink-300" />
            Περιβάλλον
          </span>
          <span className="font-medium text-ink-800">
            {health?.config?.nodeEnv || '—'}
          </span>
        </li>
      </ul>

      <p className="mt-4 border-t border-ink-50 pt-3 text-[11px] text-ink-400">
        {checkedAt
          ? `Τελευταίος έλεγχος: ${checkedAt.toLocaleTimeString('el-GR')}`
          : 'Εκκρεμεί έλεγχος'}
      </p>
    </div>
  );
}
