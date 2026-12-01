'use client';

import {
  AppWindow,
  BarChart3,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  Mail,
  Newspaper,
  Plug,
  Receipt,
  Server,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import { STATUS_LABELS, type IntegrationCheck, type IntegrationStatus } from '@/lib/integrations';

export const STATUS_STYLES: Record<
  IntegrationStatus,
  { badge: string; dot: string; icon: string }
> = {
  ok: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    dot: 'bg-emerald-500',
    icon: 'bg-emerald-50 text-emerald-600',
  },
  degraded: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-100',
    dot: 'bg-amber-500',
    icon: 'bg-amber-50 text-amber-600',
  },
  error: {
    badge: 'bg-red-50 text-red-700 ring-red-100',
    dot: 'bg-red-500',
    icon: 'bg-red-50 text-red-600',
  },
  not_configured: {
    badge: 'bg-ink-50 text-ink-500 ring-ink-100',
    dot: 'bg-ink-300',
    icon: 'bg-ink-50 text-ink-400',
  },
};

const ICONS: Record<string, LucideIcon> = {
  'vercel-frontend': AppWindow,
  'vercel-booking': CalendarClock,
  'vercel-admin': AppWindow,
  'render-backend': Server,
  'hidika-results': BarChart3,
  'hidika-referrals': ClipboardList,
  'microanalysi-invoice': Receipt,
  'microanalysi-orders': FileText,
  'microanalysi-results': FileText,
  'google-news': Newspaper,
  hapio: CalendarDays,
  brevo: Mail,
  stripe: CreditCard,
};

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function IntegrationCard({ integration }: { integration: IntegrationCheck }) {
  const Icon = ICONS[integration.id] || Plug;
  const styles = STATUS_STYLES[integration.status];

  return (
    <article className="admin-card flex flex-col p-5">
      <header className="flex items-start gap-3">
        <span
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}
        >
          <Icon className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ink-900">{integration.name}</h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${styles.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
              {STATUS_LABELS[integration.status]}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-400">{integration.description}</p>
        </div>
      </header>

      {integration.message && (
        <p
          className={`mt-3 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
            integration.status === 'error'
              ? 'border-red-100 bg-red-50 text-red-700'
              : integration.status === 'degraded'
                ? 'border-amber-100 bg-amber-50 text-amber-800'
                : 'border-ink-100 bg-ink-50 text-ink-600'
          }`}
        >
          {integration.message}
        </p>
      )}

      {integration.config.length > 0 && (
        <dl className="mt-4 space-y-1.5">
          {integration.config.map(item => (
            <div key={item.label} className="flex items-start justify-between gap-3 text-xs">
              <dt className="shrink-0 text-ink-400">{item.label}</dt>
              <dd
                className="max-w-[62%] break-words text-right font-medium text-ink-700"
                title={item.value}
              >
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {integration.usage.length > 0 && (
        <div className="mt-4 rounded-xl bg-ink-50/70 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
            Μετρικές & χρήση
          </p>
          <dl className="mt-2 space-y-1.5">
            {integration.usage.map(item => (
              <div key={item.label} className="flex items-start justify-between gap-3 text-xs">
                <dt className="text-ink-500">
                  {item.label}
                  {item.hint && <span className="mt-0.5 block text-[10px] text-ink-400">{item.hint}</span>}
                </dt>
                <dd className="shrink-0 text-right font-semibold text-ink-800">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <footer className="mt-auto flex items-center justify-between gap-2 pt-4 text-[11px] text-ink-400">
        <span className="inline-flex items-center gap-1.5">
          <Timer className="h-3 w-3" />
          {integration.latencyMs !== null ? `${integration.latencyMs} ms` : '—'}
          <span className="text-ink-300">·</span>
          {formatTime(integration.checkedAt)}
        </span>

        {integration.docsUrl && (
          <a
            href={integration.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary-700 transition hover:text-primary-800"
          >
            Docs
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </footer>
    </article>
  );
}
