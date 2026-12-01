'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { AdminAuthError } from '@/lib/auth';
import { useAdminAuth } from '@/lib/auth-context';
import { BrandMark } from '@/components/brand';

const FEATURES = [
  'Κεντρική διαχείριση χρηστών και ρόλων',
  'Έλεγχος ροών εργασίας και δεδομένων',
  'Αποκλειστική πρόσβαση σε διαχειριστές',
];

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading: sessionLoading, login } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionLoading && user) {
      router.replace('/');
    }
  }, [sessionLoading, user, router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      router.replace('/');
    } catch (err) {
      if (err instanceof AdminAuthError) {
        setError(err.message);
      } else {
        setError('Σφάλμα σύνδεσης. Δοκιμάστε ξανά.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Αριστερό πάνελ — branding */}
      <div className="relative hidden overflow-hidden bg-ink-900 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="admin-grid-bg absolute inset-0 opacity-60" />
        <div className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-primary-600/20 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-primary-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <BrandMark className="h-11 w-11" />
          <div>
            <p className="text-lg font-semibold tracking-tight text-white">
              Medi<span className="text-primary-300">send</span>
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-300">
              Admin Console
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <span className="admin-badge !bg-white/10 !text-primary-200 !ring-white/10">
            <ShieldCheck className="h-3.5 w-3.5" />
            Περιορισμένη πρόσβαση
          </span>

          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-white">
            Κέντρο διαχείρισης
            <br />
            της εφαρμογής
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-300">
            Ξεχωριστή κονσόλα για τα στοιχεία που δεν πρέπει να βλέπουν οι χρήστες του
            Medisend.
          </p>

          <ul className="mt-8 space-y-3">
            {FEATURES.map(feature => (
              <li key={feature} className="flex items-center gap-3 text-sm text-ink-200">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-500/15 text-primary-300 ring-1 ring-inset ring-primary-400/20">
                  <ArrowRight className="h-3 w-3" />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] font-medium uppercase tracking-wide text-ink-400">
          Η σύνδεση καταγράφεται και ελέγχεται από το API
        </p>
      </div>

      {/* Δεξί πάνελ — φόρμα */}
      <div className="flex items-center justify-center bg-ink-50 px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <BrandMark />
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  Medi<span className="text-primary-600">send</span>
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-400">
                  Admin Console
                </p>
              </div>
            </div>
          </div>

          <div className="admin-card p-7">
            <div className="mb-6">
              <span className="admin-badge">
                <Lock className="h-3 w-3" />
                Admin
              </span>
              <h2 className="mt-3 text-xl font-semibold tracking-tight text-ink-900">
                Σύνδεση διαχειριστή
              </h2>
              <p className="mt-1 text-sm text-ink-400">
                Χρησιμοποιήστε τα διαπιστευτήρια του λογαριασμού διαχείρισης.
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <p className="text-sm leading-snug text-red-700">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="admin-label">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="admin-input pl-10"
                    placeholder="admin@example.com"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="admin-label">
                  Κωδικός
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                  <input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="admin-input pl-10"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="admin-btn-primary w-full">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Σύνδεση…
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Είσοδος στην κονσόλα
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 border-t border-ink-50 pt-4 text-center text-[11px] leading-relaxed text-ink-400">
              Η πρόσβαση επιτρέπεται μόνο σε λογαριασμούς με ρόλο{' '}
              <span className="font-semibold text-ink-600">admin</span>.
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] text-ink-400">
            © {new Date().getFullYear()} Medisend — Εσωτερική χρήση
          </p>
        </div>
      </div>
    </div>
  );
}
