'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAdminAuth } from '@/lib/auth-context';

/**
 * Φρουρός του admin console:
 * χωρίς ενεργό session διαχειριστή → redirect στο /login.
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-50">
        <div className="flex items-center gap-3 rounded-2xl border border-ink-100 bg-white px-5 py-4 text-sm font-medium text-ink-500 shadow-panel">
          <Loader2 className="h-4 w-4 animate-spin text-primary-600" />
          Έλεγχος πρόσβασης…
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
