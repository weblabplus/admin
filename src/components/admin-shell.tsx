'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  CalendarDays,
  ChevronRight,
  FlaskConical,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plug,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLockup } from '@/components/brand';
import { useAdminAuth } from '@/lib/auth-context';

interface NavItem {
  label: string;
  icon: typeof LayoutDashboard;
  href?: string;
  soon?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Γενικά',
    items: [{ label: 'Επισκόπηση', icon: LayoutDashboard, href: '/' }],
  },
  {
    title: 'Αναλυτές',
    items: [
      { label: 'Αναλυτές', icon: Activity, href: '/analyzers' },
      { label: 'Μονάδες υγείας', icon: Building2, href: '/units' },
    ],
  },
  {
    title: 'Διαχείριση',
    items: [
      { label: 'Χρήστες', icon: Users, href: '/users' },
      { label: 'Ραντεβού', icon: CalendarDays, soon: true },
      { label: 'Εξετάσεις', icon: FlaskConical, href: '/exams' },
    ],
  },
  {
    title: 'Σύστημα',
    items: [
      { label: 'Ενοποιήσεις', icon: Plug, href: '/integrations' },
      { label: 'Οικονομικά', icon: Wallet, soon: true },
      { label: 'Ρυθμίσεις', icon: Settings, href: '/settings' },
    ],
  },
];

function initials(name?: string, email?: string) {
  const source = (name || email || 'A').trim();
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAdminAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      router.replace('/login');
    }
  };

  return (
    <div className="flex h-full flex-col bg-ink-900">
      <div className="flex items-center justify-between px-5 py-5">
        <BrandLockup />
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-lg p-2 text-ink-300 transition hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Κλείσιμο μενού"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6 pt-2">
        {NAV_GROUPS.map(group => (
          <div key={group.title}>
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">
              {group.title}
            </p>
            <ul className="space-y-1">
              {group.items.map(item => {
                const Icon = item.icon;
                const active = Boolean(item.href) && pathname === item.href;

                if (item.soon) {
                  return (
                    <li key={item.label}>
                      <span
                        className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-400"
                        title="Θα ενεργοποιηθεί σε επόμενη φάση"
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        <span className="shrink-0 whitespace-nowrap rounded-md bg-white/5 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ink-300">
                          Σύντομα
                        </span>
                      </span>
                    </li>
                  );
                }

                return (
                  <li key={item.label}>
                    <Link
                      href={item.href || '/'}
                      onClick={onNavigate}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-primary-600/15 text-white ring-1 ring-inset ring-primary-500/30'
                          : 'text-ink-200 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-primary-300' : ''}`} />
                      <span className="flex-1">{item.label}</span>
                      {active && <ChevronRight className="h-3.5 w-3.5 text-primary-300" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/5 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-xs font-bold text-white">
            {initials(user?.displayName, user?.email)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user?.displayName || 'Διαχειριστής'}
            </p>
            <p className="truncate text-[11px] text-ink-300">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="rounded-lg p-2 text-ink-300 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
            title="Αποσύνδεση"
            aria-label="Αποσύνδεση"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
          </button>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-ink-400">
          <ShieldCheck className="h-3 w-3" />
          Ασφαλής ζώνη διαχείρισης
        </p>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-ink-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarContent />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
            aria-label="Κλείσιμο μενού"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/85 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="rounded-lg border border-ink-200 p-2 text-ink-600 transition hover:bg-ink-50 lg:hidden"
              aria-label="Άνοιγμα μενού"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-400">
                Medisend Admin
              </p>
              <p className="truncate text-sm font-semibold text-ink-900">
                Κέντρο διαχείρισης εφαρμογής
              </p>
            </div>

            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Συνδεδεμένος
            </span>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
