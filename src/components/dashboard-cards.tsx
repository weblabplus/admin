import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'primary',
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  accent?: 'primary' | 'emerald' | 'amber' | 'violet';
}) {
  const accents: Record<string, string> = {
    primary: 'bg-primary-50 text-primary-600 ring-primary-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    violet: 'bg-violet-50 text-violet-600 ring-violet-100',
  };

  return (
    <div className="admin-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink-900">{value}</p>
        </div>
        <span
          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${accents[accent]}`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-4 text-xs text-ink-400">{hint}</p>
    </div>
  );
}

export function ModuleCard({
  title,
  description,
  icon: Icon,
  href,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  href?: string;
}) {
  const content = (
    <div
      className={`group rounded-xl border bg-white p-4 transition ${
        href
          ? 'border-ink-100 hover:border-primary-200 hover:shadow-sm'
          : 'border-ink-100 hover:border-ink-200'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-500 transition group-hover:bg-primary-50 group-hover:text-primary-600">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-ink-900">{title}</p>
            {href ? (
              <span className="admin-badge">Διαθέσιμο</span>
            ) : (
              <span className="admin-badge-muted">Σύντομα</span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-400">{description}</p>
        </div>
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <Link href={href} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
      {content}
    </Link>
  );
}
