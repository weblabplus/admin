'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, Save, X } from 'lucide-react';
import {
  createAnalyzer,
  parseAllowedIps,
  updateAnalyzer,
  type Analyzer,
  type AnalyzerInput,
  type AnalyzerMode,
  type AnalyzerProfile,
  type AnalyzerProtocol,
  type HealthUnit,
} from '@/lib/analyzers';

interface FormState {
  code: string;
  name: string;
  model: string;
  protocol: AnalyzerProtocol;
  mode: AnalyzerMode;
  host: string;
  port: string;
  profile: string;
  enabled: boolean;
  allowedIps: string;
  publicEndpoint: string;
  healthUnitId: string;
  checksum: boolean;
  frameSize: string;
  ackTimeoutMs: string;
  reconnectMs: string;
  hl7Version: string;
  orderMessageType: string;
}

function initialState(analyzer: Analyzer | null, profiles: AnalyzerProfile[]): FormState {
  const fallbackProfile = profiles[0]?.name ?? 'generic';
  return {
    code: analyzer?.code ?? '',
    name: analyzer?.name ?? '',
    model: analyzer?.model ?? '',
    protocol: analyzer?.protocol ?? 'ASTM',
    mode: analyzer?.mode ?? 'server',
    host: analyzer?.host ?? '0.0.0.0',
    port: String(analyzer?.port ?? 5100),
    profile: analyzer?.profile ?? fallbackProfile,
    enabled: analyzer?.enabled ?? true,
    allowedIps: (analyzer?.allowedIps ?? []).join('\n'),
    publicEndpoint: analyzer?.publicEndpoint ?? '',
    healthUnitId: analyzer?.healthUnitId ?? '',
    checksum: analyzer?.options?.checksum ?? true,
    frameSize: String(analyzer?.options?.frameSize ?? 240),
    ackTimeoutMs: String(analyzer?.options?.ackTimeoutMs ?? 10000),
    reconnectMs: String(analyzer?.options?.reconnectMs ?? 5000),
    hl7Version: analyzer?.options?.hl7Version ?? '2.5',
    orderMessageType: analyzer?.options?.orderMessageType ?? 'OML^O21',
  };
}

export function AnalyzerDialog({
  analyzer,
  profiles,
  units,
  onClose,
  onSaved,
}: {
  analyzer: Analyzer | null;
  profiles: AnalyzerProfile[];
  units: HealthUnit[];
  onClose: () => void;
  onSaved: (analyzer: Analyzer) => void;
}) {
  const [form, setForm] = useState<FormState>(() => initialState(analyzer, profiles));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editing = Boolean(analyzer);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const availableProfiles = useMemo(
    () => profiles.filter((profile) => profile.protocols.includes(form.protocol)),
    [profiles, form.protocol],
  );

  useEffect(() => {
    if (!availableProfiles.some((profile) => profile.name === form.profile) && availableProfiles[0]) {
      setForm((current) => ({ ...current, profile: availableProfiles[0].name }));
    }
  }, [availableProfiles, form.profile]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const port = Number.parseInt(form.port, 10);
    if (!form.code.trim()) {
      setError('Το code είναι υποχρεωτικό.');
      return;
    }
    if (!form.name.trim()) {
      setError('Το όνομα είναι υποχρεωτικό.');
      return;
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      setError('Η TCP port πρέπει να είναι 1–65535.');
      return;
    }
    if (form.mode === 'client' && !form.host.trim()) {
      setError('Σε client mode απαιτείται host.');
      return;
    }

    const input: AnalyzerInput = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      model: form.model.trim() || null,
      protocol: form.protocol,
      mode: form.mode,
      host: form.host.trim() || null,
      port,
      profile: form.profile,
      enabled: form.enabled,
      allowedIps: parseAllowedIps(form.allowedIps),
      publicEndpoint: form.publicEndpoint.trim() || null,
      healthUnitId: form.healthUnitId || null,
      options: {
        checksum: form.checksum,
        frameSize: Number.parseInt(form.frameSize, 10) || 240,
        ackTimeoutMs: Number.parseInt(form.ackTimeoutMs, 10) || 10000,
        reconnectMs: Number.parseInt(form.reconnectMs, 10) || 5000,
        hl7Version: form.hl7Version.trim() || '2.5',
        orderMessageType: form.orderMessageType.trim() || 'OML^O21',
      },
    };

    setSubmitting(true);
    try {
      const saved = analyzer
        ? await updateAnalyzer(analyzer.id, input)
        : await createAnalyzer(input);
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message || 'Αποτυχία αποθήκευσης αναλυτή.');
    } finally {
      setSubmitting(false);
    }
  };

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
        aria-labelledby="analyzer-dialog-title"
        className="relative my-auto w-full max-w-2xl rounded-2xl border border-ink-100 bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700"
          aria-label="Κλείσιμο"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 id="analyzer-dialog-title" className="text-base font-semibold text-ink-900">
          {editing ? `Επεξεργασία αναλυτή — ${analyzer?.name}` : 'Νέος αναλυτής'}
        </h2>
        <p className="mt-1 text-xs text-ink-400">
          Οι αλλαγές εφαρμόζονται άμεσα και επανεκκινούν τη σύνδεση του οργάνου.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <p className="text-sm leading-snug text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="analyzer-code" className="admin-label">
                Κωδικός <span className="text-red-500">*</span>
              </label>
              <input
                id="analyzer-code"
                className="admin-input"
                value={form.code}
                onChange={(e) => set('code', e.target.value)}
                placeholder="π.χ. ALINITY-1"
                maxLength={40}
                required
                disabled={editing}
              />
              {editing && <p className="mt-1 text-[11px] text-ink-400">Ο κωδικός δεν αλλάζει.</p>}
            </div>
            <div>
              <label htmlFor="analyzer-name" className="admin-label">
                Όνομα <span className="text-red-500">*</span>
              </label>
              <input
                id="analyzer-name"
                className="admin-input"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="π.χ. Abbott Alinity c1"
                maxLength={120}
                required
              />
            </div>
            <div>
              <label htmlFor="analyzer-model" className="admin-label">
                Μοντέλο
              </label>
              <input
                id="analyzer-model"
                className="admin-input"
                value={form.model}
                onChange={(e) => set('model', e.target.value)}
                placeholder="π.χ. Alinity c"
                maxLength={80}
              />
            </div>
            <div>
              <label htmlFor="analyzer-profile" className="admin-label">
                Profile
              </label>
              <select
                id="analyzer-profile"
                className="admin-input"
                value={form.profile}
                onChange={(e) => set('profile', e.target.value)}
              >
                {availableProfiles.map((profile) => (
                  <option key={profile.name} value={profile.name}>
                    {profile.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="analyzer-protocol" className="admin-label">
                Πρωτόκολλο
              </label>
              <select
                id="analyzer-protocol"
                className="admin-input"
                value={form.protocol}
                onChange={(e) => set('protocol', e.target.value as AnalyzerProtocol)}
              >
                <option value="ASTM">ASTM E1394</option>
                <option value="HL7">HL7 v2 / MLLP</option>
              </select>
            </div>
            <div>
              <label htmlFor="analyzer-mode" className="admin-label">
                Mode
              </label>
              <select
                id="analyzer-mode"
                className="admin-input"
                value={form.mode}
                onChange={(e) => set('mode', e.target.value as AnalyzerMode)}
              >
                <option value="server">Server — ο αναλυτής συνδέεται στο astra</option>
                <option value="client">Client — το astra συνδέεται στον αναλυτή</option>
              </select>
            </div>
            <div>
              <label htmlFor="analyzer-host" className="admin-label">
                Host {form.mode === 'client' && <span className="text-red-500">*</span>}
              </label>
              <input
                id="analyzer-host"
                className="admin-input"
                value={form.host}
                onChange={(e) => set('host', e.target.value)}
                placeholder={form.mode === 'server' ? '0.0.0.0' : '192.168.1.50'}
                maxLength={120}
              />
            </div>
            <div>
              <label htmlFor="analyzer-port" className="admin-label">
                TCP Port <span className="text-red-500">*</span>
              </label>
              <input
                id="analyzer-port"
                type="number"
                min={1}
                max={65535}
                className="admin-input"
                value={form.port}
                onChange={(e) => set('port', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              Μονάδα υγείας
            </p>
            <p className="mt-1 text-[11px] text-ink-400">
              Ο αναλυτής εκτελεί μόνο τις εξετάσεις της μονάδας (μέσω LOINC). Χωρίς μονάδα
              δεν γίνεται φιλτράρισμα εξετάσεων.
            </p>
            <select
              id="analyzer-health-unit"
              className="admin-input mt-2"
              value={form.healthUnitId}
              onChange={(e) => set('healthUnitId', e.target.value)}
            >
              <option value="">— Χωρίς μονάδα —</option>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name} ({unit.code})
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              Endpoint για τους αναλυτές
            </p>
            <p className="mt-1 text-[11px] text-ink-400">
              Το host:port που δηλώνεις στον αναλυτή. Αν χρησιμοποιείς ngrok, το astra το
              ανιχνεύει αυτόματα — συμπλήρωσέ το μόνο για DDNS/σταθερή IP.
            </p>
            <input
              id="analyzer-public-endpoint"
              className="mt-2 w-full rounded-lg border border-ink-100 bg-white px-3 py-2 font-mono text-xs text-ink-700 focus:border-primary-400 focus:outline-none"
              value={form.publicEndpoint}
              onChange={(e) => set('publicEndpoint', e.target.value)}
              placeholder="π.χ. 0.tcp.eu.ngrok.io:18031 ή lab.example.com:5310"
              spellCheck={false}
              maxLength={200}
            />
            <p className="mt-1 text-[11px] text-ink-400">
              Κενό = αυτόματη ανίχνευση tunnel, αλλιώς τοπικό <code>0.0.0.0:port</code>.
            </p>
          </div>

          <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              Ασφάλεια σύνδεσης
            </p>
            <p className="mt-1 text-[11px] text-ink-400">
              Επιτρεπόμενες IP/CIDR για εισερχόμενες συνδέσεις (server mode). Μία ανά γραμμή
              ή χωρισμένες με κόμμα. Κενό = χρήση global <code>ASTRA_ALLOWED_IPS</code>.
            </p>
            <textarea
              id="analyzer-allowed-ips"
              className="mt-2 w-full rounded-lg border border-ink-100 bg-white px-3 py-2 font-mono text-xs text-ink-700 focus:border-primary-400 focus:outline-none"
              rows={3}
              spellCheck={false}
              value={form.allowedIps}
              onChange={(e) => set('allowedIps', e.target.value)}
              placeholder={'203.0.113.10\n192.168.10.0/24'}
            />
            <p className="mt-1 text-[11px] text-ink-400">
              Υποστηρίζεται <code>*</code> για όλες τις διευθύνσεις (όχι προτεινόμενο).
            </p>
          </div>

          <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              Ρυθμίσεις πρωτοκόλλου
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="analyzer-frame" className="admin-label">
                  ASTM frame size
                </label>
                <input
                  id="analyzer-frame"
                  type="number"
                  min={16}
                  max={4096}
                  className="admin-input"
                  value={form.frameSize}
                  onChange={(e) => set('frameSize', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="analyzer-ack" className="admin-label">
                  ACK timeout (ms)
                </label>
                <input
                  id="analyzer-ack"
                  type="number"
                  min={500}
                  max={120000}
                  className="admin-input"
                  value={form.ackTimeoutMs}
                  onChange={(e) => set('ackTimeoutMs', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="analyzer-reconnect" className="admin-label">
                  Reconnect (ms)
                </label>
                <input
                  id="analyzer-reconnect"
                  type="number"
                  min={1000}
                  max={600000}
                  className="admin-input"
                  value={form.reconnectMs}
                  onChange={(e) => set('reconnectMs', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="analyzer-hl7" className="admin-label">
                  HL7 version
                </label>
                <input
                  id="analyzer-hl7"
                  className="admin-input"
                  value={form.hl7Version}
                  onChange={(e) => set('hl7Version', e.target.value)}
                  placeholder="2.5"
                  maxLength={10}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="analyzer-order" className="admin-label">
                  HL7 order message type
                </label>
                <input
                  id="analyzer-order"
                  className="admin-input"
                  value={form.orderMessageType}
                  onChange={(e) => set('orderMessageType', e.target.value)}
                  placeholder="OML^O21"
                  maxLength={20}
                />
              </div>
            </div>

            <label className="mt-3 flex items-center gap-2 text-sm text-ink-600">
              <input
                type="checkbox"
                checked={form.checksum}
                onChange={(e) => set('checksum', e.target.checked)}
                className="h-4 w-4 rounded border-ink-200 text-primary-600 focus:ring-primary-500"
              />
              ASTM checksum
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-600">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => set('enabled', e.target.checked)}
              className="h-4 w-4 rounded border-ink-200 text-primary-600 focus:ring-primary-500"
            />
            Ενεργός αναλυτής (εκκίνηση σύνδεσης)
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-ink-100 pt-4">
            <button type="button" onClick={onClose} className="admin-btn-ghost">
              Ακύρωση
            </button>
            <button type="submit" className="admin-btn-primary" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {editing ? 'Αποθήκευση' : 'Δημιουργία'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
