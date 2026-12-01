import { ShieldCheck } from 'lucide-react';

export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`${className} inline-flex items-center justify-center rounded-xl bg-primary-600 text-white shadow-lg shadow-primary-900/30`}
    >
      <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
    </span>
  );
}

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <BrandMark />
      <div className="leading-tight">
        <p className="text-sm font-semibold tracking-tight text-white">
          Medi<span className="text-primary-300">send</span>
        </p>
        {!compact && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-300">
            Admin Console
          </p>
        )}
      </div>
    </div>
  );
}
