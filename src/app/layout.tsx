import type { Metadata, Viewport } from 'next';
import { Geologica } from 'next/font/google';
import './globals.css';
import { AdminAuthProvider } from '@/lib/auth-context';

const geologica = Geologica({
  subsets: ['latin', 'greek'],
  variable: '--font-geologica',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Medisend Admin Console',
  description: 'Κέντρο διαχείρισης της εφαρμογής Medisend — μόνο για διαχειριστές',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#0b1220',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el" className={geologica.variable}>
      <body className="min-h-screen bg-ink-50 font-sans antialiased">
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </body>
    </html>
  );
}
