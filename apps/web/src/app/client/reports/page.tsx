'use client';

import { useCrewx } from '@/lib/crewx-context';
import { KpiCard } from '@/components/ui';
import { formatInr } from '@crewx/business-logic';

export default function ClientReportsPage() {
  const { db, activeClientId } = useCrewx();
  const events = db.events.filter((e) => e.clientId === activeClientId);
  const bookings = db.bookings.filter((b) => b.clientId === activeClientId);
  const spend = db.payments.filter((p) => p.clientId === activeClientId).reduce((s, p) => s + p.amountPaid, 0);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Client Reports</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Total Events Posted" value={events.length} />
        <KpiCard title="Total Workers Booked" value={bookings.length} />
        <KpiCard title="Total Paid (Demo)" value={formatInr(spend)} />
      </div>
    </div>
  );
}
