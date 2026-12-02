'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Beaker,
  CheckCircle2,
  KeyRound,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAdminAuth } from '@/lib/auth-context';
import {
  deleteUser,
  isSelf,
  listUsers,
  ROLE_LABELS,
  ROLE_OPTIONS,
  updateUserRole,
  type ManagedUser,
  type UserRole,
} from '@/lib/users';
import { CreateUserDialog } from '@/components/create-user-dialog';
import { DeleteUserDialog } from '@/components/delete-user-dialog';
import { EfulfillmentDialog } from '@/components/efulfillment-dialog';
import { LabProfileDialog } from '@/components/lab-profile-dialog';
import { ReferenceCentersDialog } from '@/components/reference-centers-dialog';
import { BookingLinkDialog } from '@/components/booking-link-dialog';

const ROLE_STYLES: Record<UserRole, string> = {
  admin: 'bg-violet-50 text-violet-700 ring-violet-100',
  doctor: 'bg-primary-50 text-primary-700 ring-primary-100',
  lab_technician: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
};

const ROLE_FILTERS: Array<{ value: 'all' | UserRole; label: string }> = [
  { value: 'all', label: 'Όλοι' },
  { value: 'admin', label: 'Διαχειριστές' },
  { value: 'doctor', label: 'Γιατροί' },
  { value: 'lab_technician', label: 'Τεχνικοί' },
];

function initials(user: ManagedUser) {
  const source = (user.displayName || user.email).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('el-GR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function UsersPage() {
  const { user: currentAdmin } = useAdminAuth();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ManagedUser | null>(null);
  const [pendingEfulfillment, setPendingEfulfillment] = useState<ManagedUser | null>(null);
  const [pendingLabProfile, setPendingLabProfile] = useState<ManagedUser | null>(null);
  const [pendingCenters, setPendingCenters] = useState<ManagedUser | null>(null);
  const [pendingBookingLink, setPendingBookingLink] = useState<ManagedUser | null>(null);
  const [busyRoleUid, setBusyRoleUid] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await listUsers();
      setUsers(list);
    } catch (err: any) {
      setLoadError(err?.message || 'Αδυναμία φόρτωσης χρηστών');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const counts = useMemo(() => {
    const base: Record<'all' | UserRole, number> = {
      all: users.length,
      admin: 0,
      doctor: 0,
      lab_technician: 0,
    };
    for (const user of users) {
      if (user.role in base) base[user.role] += 1;
    }
    return base;
  }, [users]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return users.filter(user => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (!term) return true;
      return (
        user.email.toLowerCase().includes(term) ||
        (user.displayName || '').toLowerCase().includes(term)
      );
    });
  }, [users, query, roleFilter]);

  const handleRoleChange = async (target: ManagedUser, role: UserRole) => {
    if (role === target.role) return;

    const previous = target.role;
    setBusyRoleUid(target.uid);
    setUsers(current => current.map(u => (u.uid === target.uid ? { ...u, role } : u)));

    try {
      await updateUserRole(target.uid, role);
      setNotice({
        kind: 'success',
        text: `Ο ρόλος του ${target.displayName || target.email} έγινε «${ROLE_LABELS[role]}».`,
      });
    } catch (err: any) {
      setUsers(current =>
        current.map(u => (u.uid === target.uid ? { ...u, role: previous } : u))
      );
      setNotice({ kind: 'error', text: err?.message || 'Αποτυχία αλλαγής ρόλου' });
    } finally {
      setBusyRoleUid(null);
    }
  };

  const handleDelete = async (target: ManagedUser) => {
    await deleteUser(target.uid);
    setUsers(current => current.filter(u => u.uid !== target.uid));
    setPendingDelete(null);
    setNotice({
      kind: 'success',
      text: `Ο χρήστης ${target.displayName || target.email} διαγράφηκε.`,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Επικεφαλίδα */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-100">
              <Users className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">
              Χρήστες
            </h1>
          </div>
          <p className="mt-2 text-sm text-ink-400">
            Διαχείριση λογαριασμών και ρόλων της εφαρμογής.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="admin-btn-ghost"
            title="Ανανέωση"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Ανανέωση</span>
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} className="admin-btn-primary">
            <UserPlus className="h-4 w-4" />
            Νέος χρήστης
          </button>
        </div>
      </section>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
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

      {/* Σύνοψη */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ROLE_FILTERS.map(filter => {
          const active = roleFilter === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => setRoleFilter(filter.value)}
              className={`admin-card flex items-center justify-between px-4 py-3 text-left transition ${
                active
                  ? 'border-primary-200 ring-2 ring-primary-500/10'
                  : 'hover:border-ink-200'
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  {filter.label}
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">
                  {counts[filter.value]}
                </p>
              </div>
              {filter.value === 'admin' && (
                <ShieldCheck className="h-4 w-4 text-violet-500" />
              )}
            </button>
          );
        })}
      </section>

      {/* Φίλτρα */}
      <section className="admin-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="admin-input pl-10"
              placeholder="Αναζήτηση με όνομα ή email…"
              aria-label="Αναζήτηση χρηστών"
            />
          </div>

          <p className="text-xs text-ink-400">
            {loading
              ? 'Φόρτωση χρηστών…'
              : `${filtered.length} από ${users.length} χρήστες`}
          </p>
        </div>

        {loadError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <div className="text-sm text-red-700">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-1 font-semibold underline underline-offset-2"
              >
                Δοκιμάστε ξανά
              </button>
            </div>
          </div>
        )}

        {/* Πίνακας */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-y-1 text-sm">
            <thead>
              <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                <th className="px-3 py-2">Χρήστης</th>
                <th className="px-3 py-2">Ρόλος</th>
                <th className="px-3 py-2">Δημιουργία</th>
                <th className="px-3 py-2 text-right">Ενέργειες</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 4 }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="bg-white">
                    <td colSpan={4} className="rounded-xl border border-ink-100 px-3 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 animate-pulse rounded-lg bg-ink-100" />
                        <div className="space-y-1.5">
                          <div className="h-3 w-40 animate-pulse rounded bg-ink-100" />
                          <div className="h-2.5 w-52 animate-pulse rounded bg-ink-50" />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}

              {!loading &&
                filtered.map(user => {
                  const self = isSelf(user, currentAdmin || undefined);
                  const busy = busyRoleUid === user.uid;

                  return (
                    <tr key={user.uid} className="group">
                      <td className="rounded-l-xl border-y border-l border-ink-100 bg-white px-3 py-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              user.role === 'admin'
                                ? 'bg-violet-100 text-violet-700'
                                : 'bg-primary-50 text-primary-700'
                            }`}
                          >
                            {initials(user)}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 truncate font-semibold text-ink-900">
                              {user.displayName || '—'}
                              {self && <span className="admin-badge-muted">Εσείς</span>}
                            </p>
                            <p className="truncate text-xs text-ink-400">{user.email}</p>
                            <p className="mt-1 flex items-center gap-1.5 text-[11px]">
                              <KeyRound className="h-3 w-3 shrink-0 text-ink-300" />
                              {user.hasEfulfillment ? (
                                <span className="truncate font-medium text-emerald-600">
                                  ΗΔΥΚΑ: {user.efulfillmentUsername || 'ρυθμισμένο'}
                                </span>
                              ) : (
                                <span className="text-ink-400">ΗΔΥΚΑ: δεν έχει ρυθμιστεί</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="border-y border-ink-100 bg-white px-3 py-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={user.role}
                            onChange={e =>
                              void handleRoleChange(user, e.target.value as UserRole)
                            }
                            disabled={self || busy}
                            className={`rounded-full border-0 px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset transition focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-70 ${ROLE_STYLES[user.role]}`}
                            aria-label={`Αλλαγή ρόλου για ${user.email}`}
                            title={
                              self
                                ? 'Δεν μπορείτε να αλλάξετε τον δικό σας ρόλο'
                                : 'Αλλαγή ρόλου'
                            }
                          >
                            {ROLE_OPTIONS.map(option => (
                              <option key={option} value={option}>
                                {ROLE_LABELS[option]}
                              </option>
                            ))}
                          </select>

                          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-400" />}
                        </div>
                      </td>

                      <td className="border-y border-ink-100 bg-white px-3 py-3 text-xs text-ink-500">
                        {formatDate(user.createdAt)}
                      </td>

                      <td className="rounded-r-xl border-y border-r border-ink-100 bg-white px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPendingEfulfillment(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary-700 transition hover:bg-primary-50"
                            title="Στοιχεία σύνδεσης ΗΔΥΚΑ (e-Prescription)"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            ΗΔΥΚΑ
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingLabProfile(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                            title="Στοιχεία εργαστηρίου για αποστολή αποτελεσμάτων"
                          >
                            <Beaker className="h-3.5 w-3.5" />
                            Εργαστήριο
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingCenters(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
                            title="Κέντρα αναφοράς: SENDERCODE, PASSWORD, barcode"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Κέντρα
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingBookingLink(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-50"
                            title="Σύνδεσμος online ραντεβού (ασθενείς)"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            Link
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(user)}
                            disabled={self}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:text-ink-300 disabled:hover:bg-transparent"
                            title={
                              self
                                ? 'Δεν μπορείτε να διαγράψετε τον εαυτό σας'
                                : 'Διαγραφή χρήστη'
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Διαγραφή
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

              {!loading && filtered.length === 0 && !loadError && (
                <tr>
                  <td colSpan={4} className="px-3 py-12">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink-50 text-ink-400">
                        <Users className="h-5 w-5" />
                      </span>
                      <p className="text-sm font-medium text-ink-700">Δεν βρέθηκαν χρήστες</p>
                      <p className="max-w-xs text-xs text-ink-400">
                        {users.length === 0
                          ? 'Δεν υπάρχουν ακόμη χρήστες. Δημιουργήστε τον πρώτο λογαριασμό.'
                          : 'Δοκιμάστε διαφορετικό όρο αναζήτησης ή φίλτρο ρόλου.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-[11px] text-ink-400">
          Οι αλλαγές ρόλου εφαρμόζονται άμεσα στο επόμενο αίτημα του χρήστη. Ο δικός σας
          λογαριασμός προστατεύεται από αλλαγή ρόλου ή διαγραφή.
        </p>
      </section>

      {createOpen && (
        <CreateUserDialog
          onClose={() => setCreateOpen(false)}
          onCreated={created => {
            setUsers(current => [created, ...current]);
            setCreateOpen(false);
            setRoleFilter('all');
            setQuery('');
            setNotice({
              kind: 'success',
              text: `Ο χρήστης ${created.displayName || created.email} δημιουργήθηκε.`,
            });
          }}
        />
      )}

      {pendingDelete && (
        <DeleteUserDialog
          user={pendingDelete}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => handleDelete(pendingDelete)}
        />
      )}

      {pendingEfulfillment && (
        <EfulfillmentDialog
          user={pendingEfulfillment}
          onClose={() => setPendingEfulfillment(null)}
          onChanged={() => void load()}
        />
      )}

      {pendingLabProfile && (
        <LabProfileDialog
          user={pendingLabProfile}
          onClose={() => setPendingLabProfile(null)}
          onChanged={() => void load()}
        />
      )}

      {pendingCenters && (
        <ReferenceCentersDialog
          user={pendingCenters}
          onClose={() => setPendingCenters(null)}
        />
      )}

      {pendingBookingLink && (
        <BookingLinkDialog
          user={pendingBookingLink}
          onClose={() => setPendingBookingLink(null)}
        />
      )}
    </div>
  );
}
