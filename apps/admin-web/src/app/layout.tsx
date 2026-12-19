import type { Metadata } from 'next';
import './globals.css';
import { AdminAuthProvider } from '@/components/auth-provider';
import { AdminShell } from '@/components/admin-shell';

export const metadata: Metadata = {
  title: 'CREWX Admin Portal | EVERY EVENT. EVERY CREW.',
  description: 'Secure Executive, Commission & Financial Admin Portal for CREWX',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AdminAuthProvider>
          <AdminShell>{children}</AdminShell>
        </AdminAuthProvider>
      </body>
    </html>
  );
}
