'use client';

import { useCrewx } from '@/lib/crewx-context';
import { KpiCard } from '@/components/ui';

export default function OpsReportsPage() {
  const { db } = useCrewx();
  const present = db.bookings.filter((b) => ['checked_in', 'checked_out', 'verified'].includes(b.attendanceStatus)).length;
  const attRate = db.bookings.length ? Math.round((present / db.bookings.length) * 100) : 0;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Operations Reports</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Attendance Rate" value={`${attRate}%`} />
        <KpiCard title="Events Managed" value={db.events.length} />
        <KpiCard title="Tickets Resolved" value={db.tickets.filter((t) => t.status === 'resolved').length} />
      </div>
    </div>
  );
}
