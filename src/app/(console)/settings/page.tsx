'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HeartPulse,
  KeyRound,
  Loader2,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  getEfulfillmentConfig,
  getLabRepoConfig,
  saveEfulfillmentConfig,
  saveLabRepoConfig,
  testEfulfillmentApiKey,
  type EfulfillmentConfigState,
  type LabRepoKeyState,
} from '@/lib/provider-settings';
import { listGlobalCenters, saveGlobalCenter, type GlobalCenterSettings } from '@/lib/reference-centers';
import { listUsers, type ManagedUser } from '@/lib/users';

type Notice = { kind: 'success' | 'error' | 'info'; text: string } | null;

interface CenterDraft {
  name: string;
  url: string;
  resultsUrl: string;
  documentsUrl: string;
  documentsUsername: string;
  documentsPassword: string;
  requiresUser: boolean;
  active: boolean;
}

function centerDraft(center: GlobalCenterSettings): CenterDraft {
  return {
    name: center.name,
    url: center.url,
    resultsUrl: center.config.resultsUrl || '',
    documentsUrl: center.config.documentsUrl || '',
    documentsUsername: center.config.documentsUsername || '',
    documentsPassword: '',
    requiresUser: Boolean(center.config.requiresUser),
    active: center.active,
  };
}

export default function ProviderSettingsPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);

  // e-Fulfillment (ΗΔΥΚΑ παραπεμπτικά) — ρυθμίσεις εφαρμογής
  const [efConfig, setEfConfig] = useState<EfulfillmentConfigState | null>(null);
  const [efApiKey, setEfApiKey] = useState('');
  const [efBaseUrl, setEfBaseUrl] = useState('');
  const [efSaving, setEfSaving] = useState(false);
  const [efTesting, setEfTesting] = useState(false);
  const [efNotice, setEfNotice] = useState<Notice>(null);
  const [testUserId, setTestUserId] = useState('');

  // Lab Data Repository — Api-Key εφαρμογής
  const [labRepo, setLabRepo] = useState<LabRepoKeyState | null>(null);
  const [labRepoKey, setLabRepoKey] = useState('');
  const [labRepoSaving, setLabRepoSaving] = useState(false);
  const [labRepoNotice, setLabRepoNotice] = useState<Notice>(null);

  // Στοιχεία εργαστηρίου: ρυθμίζονται **ανά χρήστη** (Χρήστες → Εργαστήριο)

  // Κέντρα αναφοράς — κοινές ρυθμίσεις (διευθύνσεις + credentials οφειλών)
  const [centers, setCenters] = useState<GlobalCenterSettings[]>([]);
  const [centerDrafts, setCenterDrafts] = useState<Record<string, CenterDraft>>({});
  const [centerBusyId, setCenterBusyId] = useState<string | null>(null);
  const [centerNotice, setCenterNotice] = useState<Notice>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const [ef, repo, userList, centerList] = await Promise.all([
        getEfulfillmentConfig(),
        getLabRepoConfig(),
        listUsers().catch(() => [] as ManagedUser[]),
        listGlobalCenters().catch(() => [] as GlobalCenterSettings[]),
      ]);

      setEfConfig(ef);
      setEfBaseUrl(ef.baseUrl || '');
      setLabRepo(repo);
      setCenters(centerList);
      const drafts: Record<string, CenterDraft> = {};
      for (const center of centerList) drafts[center.id] = centerDraft(center);
      setCenterDrafts(drafts);

      setUsers(userList);

      const withCredentials = userList.find(user => user.hasEfulfillment);
      setTestUserId(withCredentials?.uid || '');
    } catch (err: any) {
      setLoadError(err?.message || 'Αδυναμία φόρτωσης ρυθμίσεων');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!efNotice) return;
    const timer = setTimeout(() => setEfNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [efNotice]);

  useEffect(() => {
    if (!labRepoNotice) return;
    const timer = setTimeout(() => setLabRepoNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [labRepoNotice]);

  useEffect(() => {
    if (!centerNotice) return;
    const timer = setTimeout(() => setCenterNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [centerNotice]);

  const notify = (notice: Notice) => {
    if (!notice) return null;
    return (
      <div
        className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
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
    );
  };

  const handleSaveEf = async () => {
    setEfNotice(null);

    if (!efApiKey.trim() && !efBaseUrl.trim()) {
      setEfNotice({ kind: 'error', text: 'Συμπληρώστε νέο Api-Key ή Base URL.' });
      return;
    }
    if (efBaseUrl.trim() && !/^https?:\/\//i.test(efBaseUrl.trim())) {
      setEfNotice({ kind: 'error', text: 'Το Base URL πρέπει να ξεκινά με http(s)://' });
      return;
    }
    if (efApiKey.trim() && efApiKey.trim().length < 8) {
      setEfNotice({ kind: 'error', text: 'Το Api-Key φαίνεται πολύ μικρό.' });
      return;
    }

    setEfSaving(true);
    try {
      await saveEfulfillmentConfig({
        ...(efApiKey.trim() ? { apiKey: efApiKey.trim() } : {}),
        ...(efBaseUrl.trim() ? { baseUrl: efBaseUrl.trim() } : {}),
      });
      setEfApiKey('');
      const fresh = await getEfulfillmentConfig();
      setEfConfig(fresh);
      setEfBaseUrl(fresh.baseUrl || '');
      setEfNotice({ kind: 'success', text: 'Οι ρυθμίσεις της εφαρμογής αποθηκεύτηκαν.' });
    } catch (err: any) {
      setEfNotice({ kind: 'error', text: err?.message || 'Σφάλμα αποθήκευσης' });
    } finally {
      setEfSaving(false);
    }
  };

  const handleTestKey = async () => {
    setEfNotice(null);
    setEfTesting(true);
    try {
      const result = await testEfulfillmentApiKey(testUserId || undefined);
      if (result.ok) {
        setEfNotice({ kind: 'success', text: result.message || 'Το Api-Key είναι έγκυρο.' });
      } else {
        setEfNotice({ kind: 'error', text: result.error || 'Ο έλεγχος απέτυχε' });
      }
    } catch (err: any) {
      setEfNotice({ kind: 'error', text: err?.message || 'Ο έλεγχος απέτυχε' });
    } finally {
      setEfTesting(false);
    }
  };

  const handleSaveLabRepo = async () => {
    setLabRepoNotice(null);

    if (labRepoKey.trim().length < 8) {
      setLabRepoNotice({
        kind: 'error',
        text: 'Το Api-Key πρέπει να έχει τουλάχιστον 8 χαρακτήρες.',
      });
      return;
    }

    setLabRepoSaving(true);
    try {
      const res = await saveLabRepoConfig(labRepoKey.trim());
      setLabRepo({ apiKeyMasked: res.apiKeyMasked, apiKeySource: res.apiKeySource });
      setLabRepoKey('');
      setLabRepoNotice({ kind: 'success', text: res.message });
    } catch (err: any) {
      setLabRepoNotice({ kind: 'error', text: err?.message || 'Σφάλμα αποθήκευσης' });
    } finally {
      setLabRepoSaving(false);
    }
  };

  const handleSaveCenter = async (center: GlobalCenterSettings) => {
    const draft = centerDrafts[center.id];
    if (!draft) return;

    setCenterNotice(null);

    if (!draft.url.trim() || !/^https?:\/\//i.test(draft.url.trim())) {
      setCenterNotice({ kind: 'error', text: `Το URL κλήσεων του «${center.name}» δεν είναι έγκυρο.` });
      return;
    }
    for (const [label, value] of [
      ['URL αποτελεσμάτων', draft.resultsUrl],
      ['URL οφειλών', draft.documentsUrl],
    ] as const) {
      if (value.trim() && !/^https?:\/\//i.test(value.trim())) {
        setCenterNotice({ kind: 'error', text: `${label}: πρέπει να ξεκινά με http(s)://` });
        return;
      }
    }

    setCenterBusyId(center.id);
    try {
      await saveGlobalCenter(center.id, {
        name: draft.name.trim(),
        url: draft.url.trim(),
        active: draft.active,
        config: {
          resultsUrl: draft.resultsUrl.trim(),
          documentsUrl: draft.documentsUrl.trim(),
          documentsUsername: draft.documentsUsername.trim(),
          ...(draft.documentsPassword.trim()
            ? { documentsPassword: draft.documentsPassword.trim() }
            : {}),
          requiresUser: draft.requiresUser,
        },
      });

      const fresh = await listGlobalCenters();
      setCenters(fresh);
      const drafts: Record<string, CenterDraft> = {};
      for (const item of fresh) drafts[item.id] = centerDraft(item);
      setCenterDrafts(drafts);
      setCenterNotice({ kind: 'success', text: `Οι ρυθμίσεις «${center.name}» αποθηκεύτηκαν.` });
    } catch (err: any) {
      setCenterNotice({ kind: 'error', text: err?.message || 'Σφάλμα αποθήκευσης' });
    } finally {
      setCenterBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="admin-card flex items-center gap-3 p-6 text-sm text-ink-500">
          <Loader2 className="h-4 w-4 animate-spin text-primary-600" />
          Φόρτωση ρυθμίσεων φορέα…
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">
            Ρυθμίσεις φορέα (ΗΔΥΚΑ)
          </h1>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-ink-400">
          Όλες οι ρυθμίσεις του e-Prescription γίνονται αποκλειστικά εδώ. Οι χρήστες της
          εφαρμογής βλέπουν μόνο κατάσταση (read-only).
        </p>
      </section>

      {loadError && notify({ kind: 'error', text: loadError })}

      {/* e-Fulfillment / εφαρμογή */}
      <section className="admin-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
            <HeartPulse className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink-900">e-Fulfillment — Παραπεμπτικά</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-400">
              Api-Key εφαρμογής (χορηγείται από τον φορέα) και Base URL. Υπερισχύουν των
              μεταβλητών περιβάλλοντος του API.
            </p>
          </div>
        </div>

        <dl className="mt-4 grid gap-2 rounded-xl bg-ink-50/70 p-4 text-xs sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-500">Ενεργό Api-Key</dt>
            <dd className="font-mono font-semibold text-ink-800">
              {efConfig?.apiKeyMasked || 'δεν έχει οριστεί'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-500">Πηγή</dt>
            <dd className="font-medium text-ink-800">
              {efConfig?.apiKeySource === 'database'
                ? 'βάση δεδομένων'
                : efConfig?.apiKeySource === 'env'
                  ? 'environment'
                  : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-500">Ανανέωση σύνδεσης</dt>
            <dd className="font-medium text-ink-800">{efConfig?.refreshHours ?? '—'} ώρες</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-500">Όριο φορέα</dt>
            <dd className="font-medium text-ink-800">{efConfig?.ttlHours ?? '—'} ώρες</dd>
          </div>
        </dl>

        {efNotice && <div className="mt-4">{notify(efNotice)}</div>}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ef-new-key" className="admin-label">
              Νέο Api-Key
            </label>
            <input
              id="ef-new-key"
              type="password"
              value={efApiKey}
              onChange={e => setEfApiKey(e.target.value)}
              className="admin-input font-mono"
              placeholder="Αφήστε κενό για να μην αλλάξει"
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="ef-base-url" className="admin-label">
              Base URL
            </label>
            <input
              id="ef-base-url"
              value={efBaseUrl}
              onChange={e => setEfBaseUrl(e.target.value)}
              className="admin-input"
              placeholder="https://testeps.e-prescription.gr/efulfillment"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <label htmlFor="ef-test-user" className="admin-label">
              Έλεγχος με στοιχεία χρήστη
            </label>
            <select
              id="ef-test-user"
              value={testUserId}
              onChange={e => setTestUserId(e.target.value)}
              className="admin-input"
            >
              <option value="">(δικά μου στοιχεία)</option>
              {users
                .filter(user => user.hasEfulfillment)
                .map(user => (
                  <option key={user.uid} value={user.uid}>
                    {(user.displayName || user.email) + ' · ' + (user.efulfillmentUsername || '')}
                  </option>
                ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleTestKey()}
              disabled={efTesting || efSaving}
              className="admin-btn-ghost"
            >
              {efTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              Δοκιμή Api-Key
            </button>
            <button
              type="button"
              onClick={() => void handleSaveEf()}
              disabled={efSaving || efTesting}
              className="admin-btn-primary"
            >
              {efSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Αποθήκευση
            </button>
          </div>
        </div>
      </section>

      {/* Lab Data Repository */}
      <section className="admin-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-100">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink-900">
              Lab Data Repository — Αποτελέσματα
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-400">
              Api-Key εφαρμογής για την αποστολή αποτελεσμάτων και το master data στον φορέα.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl bg-ink-50/70 px-4 py-3 text-xs">
          <span className="text-ink-500">
            Ενεργό:{' '}
            <strong className="font-mono text-ink-800">{labRepo?.apiKeyMasked || '—'}</strong>
          </span>
          <span className="text-ink-500">
            Πηγή:{' '}
            <strong className="font-medium text-ink-800">
              {labRepo?.apiKeySource === 'database'
                ? 'βάση δεδομένων'
                : labRepo?.apiKeySource === 'env'
                  ? 'environment'
                  : 'κενό'}
            </strong>
          </span>
        </div>

        {labRepoNotice && <div className="mt-4">{notify(labRepoNotice)}</div>}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-sm">
            <label htmlFor="lab-repo-key" className="admin-label">
              Νέο Api-Key
            </label>
            <input
              id="lab-repo-key"
              type="password"
              value={labRepoKey}
              onChange={e => setLabRepoKey(e.target.value)}
              className="admin-input font-mono"
              placeholder="Τουλάχιστον 8 χαρακτήρες"
              autoComplete="off"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleSaveLabRepo()}
            disabled={labRepoSaving || labRepoKey.trim().length < 8}
            className="admin-btn-primary"
          >
            {labRepoSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Αποθήκευση Api-Key
          </button>
        </div>
      </section>


      {/* Κέντρα αναφοράς — κοινές ρυθμίσεις */}
      <section className="admin-card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
            <Send className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink-900">Κέντρα Αναφοράς — κοινές ρυθμίσεις</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-400">
              Διευθύνσεις κλήσεων / αποτελεσμάτων / οφειλών και username/password οφειλών. Ισχύουν
              για όλους τους χρήστες· τα SENDERCODE, PASSWORD (SLIS), ο κωδικός κέντρου (οφειλών) και
              τα barcode ρυθμίζονται ανά χρήστη (Χρήστες → Κέντρα).
            </p>
          </div>
        </div>

        {centerNotice && <div className="mt-4">{notify(centerNotice)}</div>}

        {centers.length === 0 ? (
          <p className="mt-4 rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-500">
            Δεν υπάρχουν κέντρα αναφοράς.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {centers.map(center => {
              const draft = centerDrafts[center.id];
              if (!draft) return null;
              const busy = centerBusyId === center.id;

              const patch = (value: Partial<CenterDraft>) =>
                setCenterDrafts(current => ({
                  ...current,
                  [center.id]: { ...current[center.id], ...value },
                }));

              return (
                <div key={center.id} className="rounded-xl border border-ink-100 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink-900">{center.name}</h3>
                    <label className="flex items-center gap-2 text-xs text-ink-600">
                      <input
                        type="checkbox"
                        checked={draft.active}
                        onChange={e => patch({ active: e.target.checked })}
                        className="h-4 w-4 rounded border-ink-300 text-primary-600 focus:ring-primary-500"
                      />
                      Ενεργό
                    </label>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`c-name-${center.id}`} className="admin-label">
                        Όνομα
                      </label>
                      <input
                        id={`c-name-${center.id}`}
                        value={draft.name}
                        onChange={e => patch({ name: e.target.value })}
                        className="admin-input"
                      />
                    </div>
                    <div>
                      <label htmlFor={`c-url-${center.id}`} className="admin-label">
                        URL κλήσεων (SLIS)
                      </label>
                      <input
                        id={`c-url-${center.id}`}
                        value={draft.url}
                        onChange={e => patch({ url: e.target.value })}
                        className="admin-input font-mono text-xs"
                        placeholder="http://host:port/SLISMESSAGE"
                      />
                    </div>
                    <div>
                      <label htmlFor={`c-results-${center.id}`} className="admin-label">
                        URL αποτελεσμάτων
                      </label>
                      <input
                        id={`c-results-${center.id}`}
                        value={draft.resultsUrl}
                        onChange={e => patch({ resultsUrl: e.target.value })}
                        className="admin-input font-mono text-xs"
                        placeholder="http://host:port/RESULTS"
                      />
                    </div>
                    <div>
                      <label htmlFor={`c-docs-${center.id}`} className="admin-label">
                        URL οφειλών (παραστατικά)
                      </label>
                      <input
                        id={`c-docs-${center.id}`}
                        value={draft.documentsUrl}
                        onChange={e => patch({ documentsUrl: e.target.value })}
                        className="admin-input font-mono text-xs"
                        placeholder="http://host:port"
                      />
                    </div>
                    <div>
                      <label htmlFor={`c-user-${center.id}`} className="admin-label">
                        Username οφειλών
                      </label>
                      <input
                        id={`c-user-${center.id}`}
                        value={draft.documentsUsername}
                        onChange={e => patch({ documentsUsername: e.target.value })}
                        className="admin-input"
                        autoComplete="off"
                      />
                    </div>
                    <div>
                      <label htmlFor={`c-pass-${center.id}`} className="admin-label">
                        {center.config.hasDocumentsPassword
                          ? 'Νέο password οφειλών (προαιρετικό)'
                          : 'Password οφειλών'}
                      </label>
                      <input
                        id={`c-pass-${center.id}`}
                        type="password"
                        value={draft.documentsPassword}
                        onChange={e => patch({ documentsPassword: e.target.value })}
                        className="admin-input font-mono"
                        placeholder={center.config.hasDocumentsPassword ? '•••••••• (ορίστηκε)' : ''}
                        autoComplete="new-password"
                      />
                    </div>
                    <label className="flex items-center gap-2 self-end pb-2 text-xs text-ink-600">
                      <input
                        type="checkbox"
                        checked={draft.requiresUser}
                        onChange={e => patch({ requiresUser: e.target.checked })}
                        className="h-4 w-4 rounded border-ink-300 text-primary-600 focus:ring-primary-500"
                      />
                      Απαιτεί &lt;USER&gt; (PASSWORD ανά χρήστη)
                    </label>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleSaveCenter(center)}
                      disabled={busy}
                      className="admin-btn-primary !py-2 !text-xs"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      Αποθήκευση
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-[11px] leading-relaxed text-ink-400">
        Τα username/password κάθε χρήστη για τον φορέα ρυθμίζονται στη σελίδα{' '}
        <strong className="text-ink-600">Χρήστες → ΗΔΥΚΑ</strong>, τα στοιχεία εργαστηρίου
        (επωνυμία, ΑΦΜ, κωδικός ΕΟΠΥΥ) στη σελίδα{' '}
        <strong className="text-ink-600">Χρήστες → Εργαστήριο</strong> και τα SENDERCODE /
        PASSWORD / κωδικός κέντρου / barcode στη σελίδα{' '}
        <strong className="text-ink-600">Χρήστες → Κέντρα</strong>. Εδώ ρυθμίζονται μόνο τα κοινά
        στοιχεία (Api-Key εφαρμογής, διευθύνσεις κέντρων).
      </p>
    </div>
  );
}
