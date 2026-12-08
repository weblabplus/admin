'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  addUnitExam,
  assignUnitMember,
  createUnit,
  listDirectoryUsers,
  listExamMappings,
  listUnitExams,
  listUnitMembers,
  listUnits,
  removeUnitExam,
  removeUnitMember,
  syncUnitsFromHdyka,
  type DirectoryUser,
  type ExamMapping,
  type HealthUnit,
  type UnitExam,
  type UnitMember,
} from '@/lib/analyzers';

export default function UnitsPage() {
  const [units, setUnits] = useState<HealthUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [unitExams, setUnitExams] = useState<UnitExam[]>([]);
  const [loadingExams, setLoadingExams] = useState(false);
  const [catalog, setCatalog] = useState<ExamMapping[]>([]);
  const [catalogQuery, setCatalogQuery] = useState('');
  const [members, setMembers] = useState<UnitMember[]>([]);
  const [directory, setDirectory] = useState<DirectoryUser[]>([]);
  const [memberQuery, setMemberQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');

  const selected = useMemo(() => units.find((unit) => unit.id === selectedId) ?? null, [units, selectedId]);

  const loadUnits = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listUnits();
      setUnits(list);
      setError(null);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } catch (err) {
      setError((err as Error).message || 'Αδυναμία φόρτωσης μονάδων');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void loadUnits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadExams = useCallback(async (unitId: string) => {
    setLoadingExams(true);
    try {
      setUnitExams(await listUnitExams(unitId));
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αδυναμία φόρτωσης εξετάσεων' });
    } finally {
      setLoadingExams(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      void loadExams(selectedId);
      void listUnitMembers(selectedId)
        .then(setMembers)
        .catch(() => setMembers([]));
    } else {
      setUnitExams([]);
      setMembers([]);
    }
  }, [selectedId, loadExams]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const list = await listDirectoryUsers(memberQuery);
        if (active) setDirectory(list);
      } catch {
        if (active) setDirectory([]);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [memberQuery]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const list = await listExamMappings(catalogQuery);
        if (active) setCatalog(list);
      } catch {
        /* αγνοούμε — εμφανίζεται μήνυμα στην προσθήκη */
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [catalogQuery]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    setBusy(true);
    try {
      const unit = await createUnit({ code: newCode.trim().toUpperCase(), name: newName.trim() });
      setNewCode('');
      setNewName('');
      setNotice({ kind: 'success', text: `Η μονάδα ${unit.name} δημιουργήθηκε.` });
      await loadUnits();
      setSelectedId(unit.id);
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία δημιουργίας' });
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (exam: ExamMapping) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await addUnitExam(selectedId, exam.id);
      setNotice({ kind: 'success', text: `Η εξέταση ${exam.examCode} προστέθηκε στη μονάδα.` });
      await loadExams(selectedId);
      await loadUnits();
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία προσθήκης' });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (examMappingId: string, examCode: string) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await removeUnitExam(selectedId, examMappingId);
      setNotice({ kind: 'success', text: `Η εξέταση ${examCode} αφαιρέθηκε.` });
      await loadExams(selectedId);
      await loadUnits();
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία αφαίρεσης' });
    } finally {
      setBusy(false);
    }
  };

  const assignedIds = new Set(unitExams.map((entry) => entry.exam.id));
  const available = catalog.filter((exam) => !assignedIds.has(exam.id));

  const handleSync = async () => {
    setBusy(true);
    try {
      const result = await syncUnitsFromHdyka();
      setNotice({
        kind: 'success',
        text: `Συγχρονισμός ΗΔΥΚΑ: ${result.unitsCreated} νέες μονάδες, ${result.memberships} μέλη, ${result.skipped} χωρίς στοιχεία φορέα.`,
      });
      await loadUnits();
      if (selectedId) {
        setMembers(await listUnitMembers(selectedId));
      }
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία συγχρονισμού' });
    } finally {
      setBusy(false);
    }
  };

  const handleAssignMember = async (user: DirectoryUser) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await assignUnitMember(selectedId, {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
      });
      setMembers(await listUnitMembers(selectedId));
      await loadUnits();
      setMemberQuery('');
      setNotice({ kind: 'success', text: `Ο χρήστης ${user.name ?? user.email} συνδέθηκε.` });
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία σύνδεσης χρήστη' });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (member: UnitMember) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await removeUnitMember(selectedId, member.userId);
      setMembers(await listUnitMembers(selectedId));
      await loadUnits();
      setNotice({ kind: 'success', text: 'Ο χρήστης αποσυνδέθηκε από τη μονάδα.' });
    } catch (err) {
      setNotice({ kind: 'error', text: (err as Error).message || 'Αποτυχία αποσύνδεσης' });
    } finally {
      setBusy(false);
    }
  };

  const memberIds = new Set(members.map((member) => member.userId));
  const assignable = directory.filter((user) => !memberIds.has(user.id));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
              <Building2 className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">
              Μονάδες υγείας
            </h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-400">
            Κάθε αναλυτής ανήκει σε μονάδα. Οι εξετάσεις που αντιστοιχίζονται εδώ (με κλειδί
            LOINC) είναι αυτές που φορτώνονται στον αναλυτή και στις οποίες επιστρέφουν τα
            αποτελέσματα.
          </p>
        </div>
        <button type="button" onClick={() => void loadUnits()} disabled={loading} className="admin-btn-ghost">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Ανανέωση
        </button>
        <button type="button" onClick={() => void handleSync()} disabled={busy} className="admin-btn-primary">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Συγχρονισμός από ΗΔΥΚΑ
        </button>
      </section>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[320px,1fr]">
        <section className="space-y-4">
          <form onSubmit={handleCreate} className="admin-card space-y-3 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
              Νέα μονάδα
            </p>
            <input
              className="admin-input"
              placeholder="Κωδικός (π.χ. IATREIO-1)"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              maxLength={40}
            />
            <input
              className="admin-input"
              placeholder="Επωνυμία μονάδας"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={120}
            />
            <button type="submit" className="admin-btn-primary w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Δημιουργία
            </button>
          </form>

          <div className="admin-card overflow-hidden">
            <ul className="divide-y divide-ink-50">
              {loading && (
                <li className="flex items-center gap-2 px-4 py-6 text-sm text-ink-400">
                  <Loader2 className="h-4 w-4 animate-spin" /> Φόρτωση…
                </li>
              )}
              {!loading && units.length === 0 && (
                <li className="px-4 py-6 text-sm text-ink-400">Δεν υπάρχουν μονάδες ακόμη.</li>
              )}
              {units.map((unit) => (
                <li key={unit.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(unit.id)}
                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition ${
                      selectedId === unit.id ? 'bg-primary-50/60' : 'hover:bg-ink-50/60'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-900">{unit.name}</span>
                      <span className="block font-mono text-[11px] text-ink-400">
                        {unit.code}
                        {unit.vatNumber ? ` · ΑΦΜ ${unit.vatNumber}` : ''}
                      </span>
                    </span>
                    <span className="shrink-0 space-y-1 text-right">
                      <span className="block rounded-md bg-ink-50 px-1.5 py-0.5 text-[10px] font-semibold text-ink-500">
                        {unit.examCount ?? 0} εξετάσεις
                      </span>
                      <span className="block rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                        {unit.memberCount ?? 0} χρήστες
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="admin-card p-4">
          {!selected ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-ink-400">
              <Building2 className="h-6 w-6 text-ink-300" />
              <p>Επίλεξε μονάδα για να διαχειριστείς τις εξετάσεις της.</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink-900">{selected.name}</h2>
                  <p className="font-mono text-[11px] text-ink-400">
                    {selected.code}
                    {selected.vatNumber ? ` · ΑΦΜ ${selected.vatNumber}` : ''}
                    {selected.hdykaUnitId ? ` · ΗΔΥΚΑ ${selected.hdykaUnitId}` : ''}
                  </p>
                </div>
                <span className="rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-700">
                  {unitExams.filter((entry) => entry.active).length} ενεργές εξετάσεις
                </span>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  Χρήστες μονάδας ({members.length})
                </p>
                {members.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-ink-100 px-3 py-4 text-center text-sm text-ink-400">
                    Κανένας χρήστης. Σύνδεσε από τη λίστα ή τρέξε συγχρονισμό ΗΔΥΚΑ.
                  </p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {members.map((member) => (
                      <li
                        key={member.id}
                        className="flex items-center gap-2 rounded-full border border-ink-100 bg-white px-2.5 py-1 text-xs text-ink-700"
                      >
                        <span className="font-medium">{member.userName ?? member.userEmail}</span>
                        <span className="font-mono text-[10px] text-ink-400">{member.userEmail}</span>
                        <span
                          className={`rounded px-1 py-0.5 text-[9px] font-semibold uppercase ${
                            member.source === 'hdyka'
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-ink-50 text-ink-500'
                          }`}
                        >
                          {member.source === 'hdyka' ? 'ΗΔΥΚΑ' : 'manual'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRemoveMember(member)}
                          disabled={busy}
                          className="rounded p-0.5 text-ink-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          title="Αποσύνδεση χρήστη"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="relative mt-3">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-300" />
                  <input
                    className="admin-input pl-9"
                    placeholder="Αναζήτηση χρήστη (όνομα/email) για σύνδεση…"
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                  />
                </div>
                {memberQuery.trim().length > 0 && (
                  <ul className="mt-2 max-h-40 divide-y divide-ink-50 overflow-auto rounded-lg border border-ink-100">
                    {assignable.length === 0 && (
                      <li className="px-3 py-3 text-center text-xs text-ink-400">Κανένας διαθέσιμος χρήστης.</li>
                    )}
                    {assignable.map((user) => (
                      <li key={user.id} className="flex items-center gap-2 px-3 py-2">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-ink-800">{user.name ?? '—'}</span>
                          <span className="block font-mono text-[11px] text-ink-400">{user.email}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleAssignMember(user)}
                          disabled={busy}
                          className="rounded-lg p-1.5 text-ink-500 transition hover:bg-primary-50 hover:text-primary-700 disabled:opacity-40"
                          title="Σύνδεση στη μονάδα"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  Εξετάσεις μονάδας
                </p>
                {loadingExams ? (
                  <div className="flex items-center gap-2 py-6 text-sm text-ink-400">
                    <Loader2 className="h-4 w-4 animate-spin" /> Φόρτωση…
                  </div>
                ) : unitExams.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-ink-100 px-3 py-6 text-center text-sm text-ink-400">
                    Καμία εξέταση ακόμη. Πρόσθεσε από τον κατάλογο δεξιά.
                  </p>
                ) : (
                  <ul className="divide-y divide-ink-50 rounded-lg border border-ink-100">
                    {unitExams.map((entry) => (
                      <li key={entry.id} className="flex items-center gap-3 px-3 py-2">
                        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-primary-500" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-ink-800">{entry.exam.examName}</span>
                          <span className="block font-mono text-[11px] text-ink-400">
                            {entry.exam.examCode} · LOINC {entry.exam.loincCode}
                            {entry.exam.analyzerCode ? ` · ${entry.exam.analyzerCode}` : ''}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRemove(entry.exam.id, entry.exam.examCode)}
                          disabled={busy}
                          className="rounded p-1.5 text-ink-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          title="Αφαίρεση από τη μονάδα"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  Προσθήκη από τον κατάλογο εξετάσεων
                </p>
                <div className="relative mb-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-300" />
                  <input
                    className="admin-input pl-9"
                    placeholder="Αναζήτηση με κωδικό, όνομα ή LOINC…"
                    value={catalogQuery}
                    onChange={(e) => setCatalogQuery(e.target.value)}
                  />
                </div>
                <ul className="max-h-64 divide-y divide-ink-50 overflow-auto rounded-lg border border-ink-100">
                  {available.length === 0 && (
                    <li className="px-3 py-6 text-center text-sm text-ink-400">
                      {catalog.length === 0 ? 'Ο κατάλογος είναι κενός.' : 'Όλες οι εξετάσεις έχουν προστεθεί.'}
                    </li>
                  )}
                  {available.map((exam) => (
                    <li key={exam.id} className="flex items-center gap-3 px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-ink-800">{exam.examName}</span>
                        <span className="block font-mono text-[11px] text-ink-400">
                          {exam.examCode} · LOINC {exam.loincCode}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleAdd(exam)}
                        disabled={busy}
                        className="rounded-lg p-1.5 text-ink-500 transition hover:bg-primary-50 hover:text-primary-700 disabled:opacity-40"
                        title="Προσθήκη στη μονάδα"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>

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
          <button type="button" onClick={() => setNotice(null)} className="ml-2 opacity-80" aria-label="Κλείσιμο">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
