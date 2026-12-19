'use client';

import Link from 'next/link';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientBookingsPage() {
  const { db, activeClientId } = useCrewx();
  const bookings = db.bookings.filter((b) => b.clientId === activeClientId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Bookings ({bookings.length})</h1>
      <div className="space-y-2.5">
        {bookings.map((b) => {
          const ev = db.events.find((e) => e.id === b.eventId);
          const fl = db.freelancers.find((f) => f.id === b.freelancerId);
          const req = db.requirements.find((r) => r.id === b.requirementId);
          return (
            <Link key={b.id} href={`/client/bookings/${b.id}`} className="block bg-white rounded-2xl border border-gray-200 p-4 hover:border-[#FF6B2C]">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div><p className="font-bold text-sm">{b.bookingCode} · {fl?.fullName} ({req?.jobRole})</p><p className="text-xs text-gray-500">{ev?.title} · {ev?.eventDate} · {formatInr(b.agreedPayout)}</p></div>
                <div className="flex gap-2"><StatusBadge status={b.attendanceStatus} /><StatusBadge status={b.status} /></div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
