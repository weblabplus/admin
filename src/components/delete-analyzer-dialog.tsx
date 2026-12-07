'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Trash2, X } from 'lucide-react';
import { deleteAnalyzer, type Analyzer } from '@/lib/analyzers';

export function DeleteAnalyzerDialog({
  analyzer,
  onClose,
  onDeleted,
}: {
  analyzer: Analyzer;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAnalyzer(analyzer.id);
      onDeleted();
    } catch (err) {
      setError((err as Error).message || 'Αποτυχία διαγραφής.');
      setBusy(false);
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
        aria-labelledby="delete-analyzer-title"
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

        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600">
          <Trash2 className="h-4 w-4" />
        </span>
        <h2 id="delete-analyzer-title" className="mt-3 text-base font-semibold text-ink-900">
          Διαγραφή αναλυτή
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          Ο αναλυτής <strong>{analyzer.name}</strong> ({analyzer.code}) θα διαγραφεί και η
          σύνδεσή του θα τερματιστεί. Τα ιστορικά μηνύματα και αποτελέσματα παραμένουν.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="admin-btn-ghost" disabled={busy}>
            Ακύρωση
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Διαγραφή
          </button>
        </div>
      </div>
    </div>
  );
}
