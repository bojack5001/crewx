import Link from 'next/link';
import { PublicShell } from '@/components/shells';

export default function ForClientsPage() {
  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 py-14 space-y-6">
        <h1 className="text-3xl font-black text-[#111111]">CREWX for Event Organisers & Brands</h1>
        <p className="text-gray-600">Hire verified promoters, hostesses, registration staff, volunteers, and technical crew with transparent GST quotations and real-time deployment tracking.</p>
        <div className="flex gap-3">
          <Link href="/client/dashboard" className="px-5 py-3 rounded-xl bg-[#FF6B2C] text-white font-bold text-sm">Open Client Portal</Link>
          <Link href="/client/events/create" className="px-5 py-3 rounded-xl bg-[#111111] text-white font-bold text-sm">Post an Event</Link>
        </div>
      </div>
    </PublicShell>
  );
}
