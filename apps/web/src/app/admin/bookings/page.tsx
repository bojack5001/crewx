'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminBookingsPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">All Bookings ({db.bookings.length})</h1>
      {db.bookings.map((b) => (<div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{b.bookingCode}</p><p className="text-xs text-gray-500">{formatInr(b.agreedPayout)}</p></div><div className="flex gap-2"><StatusBadge status={b.attendanceStatus} /><StatusBadge status={b.status} /></div></div>))}
    </div>
  );
}
