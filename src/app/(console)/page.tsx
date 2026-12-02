'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  FileText,
  FlaskConical,
  Plug,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useAdminAuth } from '@/lib/auth-context';
import { ModuleCard, StatCard } from '@/components/dashboard-cards';
import { SystemStatus } from '@/components/system-status';
import { listUsers } from '@/lib/users';

interface UserStats {
  total: number;
  admins: number;
  doctors: number;
  technicians: number;
}

const MODULES: Array<{
  title: string;
  description: string;
  icon: typeof Users;
  href?: string;
}> = [
  {
    title: 'Χρήστες & ρόλοι',
    description: 'Διαχείριση λογαριασμών, ρόλων και δικαιωμάτων πρόσβασης.',
    icon: Users,
    href: '/users',
  },
  {
    title: 'Ραντεβού',
    description: 'Προβολή και έλεγχος των online ραντεβού της εφαρμογής.',
    icon: CalendarDays,
  },
  {
    title: 'Κατάλογος εξετάσεων',
    description: 'Master Data: συγχρονισμός exam_catalog, exam_loinc και παραμέτρων.',
    icon: FlaskConical,
    href: '/exams',
  },
  {
    title: 'Ενοποιήσεις',
    description: 'Health checks και μετρικές για Vercel/Render, ΗΔΥΚΑ, Microanalysi, Hapio, Brevo, Stripe.',
    icon: Plug,
    href: '/integrations',
  },    {
    title: 'Οικονομικά',
    description: 'Σύνοψη κινήσεων και παρακολούθηση εκκρεμοτήτων.',
    icon: Wallet,
  },
  {
    title: 'Ρυθμίσεις',
    description: 'Api-Key εφαρμογής, στοιχεία εργαστηρίου και κλειδώματα φορέα.',
    icon: Settings,
    href: '/settings',
  },
];

function todayLabel() {
  return new Date().toLocaleDateString('el-GR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function DashboardPage() {
  const { user } = useAdminAuth();
  const firstName = (user?.displayName || user?.email || 'Διαχειριστή').split('@')[0].split(' ')[0];

  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    listUsers()
      .then(users => {
        if (cancelled) return;
        setUserStats({
          total: users.length,
          admins: users.filter(item => item.role === 'admin').length,
          doctors: users.filter(item => item.role === 'doctor').length,
          technicians: users.filter(item => item.role === 'lab_technician').length,
        });
      })
      .catch(() => {
        if (!cancelled) setUsersError(true);
      })
      .finally(() => {
        if (!cancelled) setUsersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const usersHint = usersError
    ? 'Δεν ήταν δυνατή η φόρτωση'
    : userStats
      ? `${userStats.admins} διαχειριστές · ${userStats.doctors} γιατροί · ${userStats.technicians} τεχνικοί`
      : usersLoading
        ? 'Φόρτωση…'
        : 'Δεν υπάρχουν χρήστες';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Επικεφαλίδα */}
      <section className="admin-card relative overflow-hidden p-6 sm:p-7">
        <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-primary-50" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-400">
              {todayLabel()}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
              Καλώς ήρθες, {firstName}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-400">
              Αυτή είναι η ξεχωριστή κονσόλα διαχείρισης του Medisend. Οι λειτουργίες θα
              ενεργοποιούνται σταδιακά — προς το παρόν βλέπεις τη δομή του dashboard.
            </p>
          </div>

          <span className="admin-badge shrink-0 self-start sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin session
          </span>
        </div>
      </section>

      {/* KPI */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Χρήστες"
          value={usersLoading ? '…' : userStats ? String(userStats.total) : '—'}
          hint={usersHint}
          icon={Users}
          accent="primary"
        />
        <StatCard
          label="Ραντεβού σήμερα"
          value="—"
          hint="Αναμένει σύνδεση δεδομένων"
          icon={CalendarDays}
          accent="violet"
        />
        <StatCard
          label="Παραπεμπτικά"
          value="—"
          hint="Αναμένει σύνδεση δεδομένων"
          icon={FileText}
          accent="amber"
        />
        <StatCard
          label="Έσοδα μήνα"
          value="—"
          hint="Αναμένει σύνδεση δεδομένων"
          icon={Wallet}
          accent="emerald"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Ενότητες */}
        <section className="admin-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink-900">Ενότητες διαχείρισης</h2>
              <p className="mt-0.5 text-xs text-ink-400">
                Οι επόμενες λειτουργίες της κονσόλας
              </p>
            </div>
            <Sparkles className="h-4 w-4 text-primary-500" />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {MODULES.map(module => (
              <ModuleCard
                key={module.title}
                title={module.title}
                description={module.description}
                icon={module.icon}
                href={module.href}
              />
            ))}
          </div>

          <p className="mt-4 rounded-xl bg-ink-50 px-3.5 py-3 text-[11px] leading-relaxed text-ink-500">
            Οι ενότητες είναι έτοιμες σε επίπεδο παρουσίασης. Μόλις οριστούν οι λειτουργίες,
            θα συνδεθούν με τα αντίστοιχα admin endpoints του API.
          </p>
        </section>

        {/* Πλαϊνές κάρτες */}
        <div className="space-y-6">
          <SystemStatus />

          <div className="admin-card p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-ink-400" />
              <h2 className="text-sm font-semibold text-ink-900">Ενεργή συνεδρία</h2>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-400">Όνομα</dt>
                <dd className="text-right font-medium text-ink-800">
                  {user?.displayName || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-400">Email</dt>
                <dd className="max-w-[60%] break-all text-right font-medium text-ink-800">
                  {user?.email || '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-400">Ρόλος</dt>
                <dd className="text-right font-medium text-ink-800">admin</dd>
              </div>
            </dl>

            <p className="mt-4 inline-flex items-center gap-1.5 border-t border-ink-50 pt-3 text-[11px] font-medium text-primary-700">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Ξεχωριστό session από την εφαρμογή χρηστών
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
