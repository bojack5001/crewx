'use client';

import Link from 'next/link';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerBookingsPage() {
  const { db, activeFreelancerId, respondBookingOffer } = useCrewx();
  const bookings = db.bookings.filter((b) => b.freelancerId === activeFreelancerId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">My Bookings ({bookings.length})</h1>
      {bookings.map((b) => {
        const ev = db.events.find((e) => e.id === b.eventId);
        const req = db.requirements.find((r) => r.id === b.requirementId);
        return (
          <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2">
            <div className="flex justify-between"><Link href={`/manpower/bookings/${b.id}`} className="font-bold text-sm hover:text-[#FF6B2C]">{b.bookingCode} · {req?.jobRole}</Link><StatusBadge status={b.status} /></div>
            <p className="text-xs text-gray-600">{ev?.title} · {ev?.eventDate} · {b.reportingLocation} ({b.reportingTime})</p>
            <p className="text-sm font-black text-[#16A34A]">{formatInr(b.agreedPayout)} (100% yours)</p>
            {b.status === 'offered' && (
              <div className="flex gap-2 pt-2">
                <button onClick={() => respondBookingOffer(b.id, true)} className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Accept Offer</button>
                <button onClick={() => respondBookingOffer(b.id, false)} className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold">Decline</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
