import type { Metadata } from 'next';
import './globals.css';
import { OperationsAuthProvider } from '@/components/auth-provider';
import { OperationsShell } from '@/components/operations-shell';

export const metadata: Metadata = {
  title: 'CREWX Operations Portal | EVERY EVENT. EVERY CREW.',
  description: 'Internal Event Workforce Operations Dashboard for CREWX',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <OperationsAuthProvider>
          <OperationsShell>{children}</OperationsShell>
        </OperationsAuthProvider>
      </body>
    </html>
  );
}
