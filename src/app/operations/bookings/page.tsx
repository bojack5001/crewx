'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsBookingsPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Confirmed Bookings ({db.bookings.length})</h1>
      <div className="space-y-2">{db.bookings.map((b) => {
        const ev = db.events.find((e) => e.id === b.eventId);
        const fl = db.freelancers.find((f) => f.id === b.freelancerId);
        return <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{b.bookingCode} · {fl?.fullName}</p><p className="text-xs text-gray-500">{ev?.title} · {b.reportingLocation} ({b.reportingTime})</p></div><StatusBadge status={b.status} /></div>;
      })}</div>
    </div>
  );
}
