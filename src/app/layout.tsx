import type { Metadata, Viewport } from 'next';
import './globals.css';
import { CrewxProvider } from '@/lib/crewx-context';

export const metadata: Metadata = {
  title: 'CREWX — EVERY EVENT. EVERY CREW.',
  description:
    'Independent event workforce marketplace directly connecting event organisers with verified freelance event professionals.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#FF6B2C',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#F7F8FA] text-[#222222] antialiased">
        <CrewxProvider>{children}</CrewxProvider>
      </body>
    </html>
  );
}
