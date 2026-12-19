'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsReplacementsPage() {
  const { db, verifyAttendance } = useCrewx();
  const list = db.bookings.filter((b) => b.status === 'replacement_requested' || b.attendanceStatus === 'absent');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Replacements Queue ({list.length})</h1>
      {list.length === 0 ? <div className="bg-white rounded-2xl p-6 text-sm text-gray-500">No replacement requests active.</div> : list.map((b) => {
        const fl = db.freelancers.find((f) => f.id === b.freelancerId);
        return <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{b.bookingCode} · {fl?.fullName}</p><StatusBadge status={b.status} /></div><button onClick={() => verifyAttendance(b.id, 'verified')} className="px-3 py-1.5 rounded-lg bg-[#FF6B2C] text-white text-xs font-bold">Mark Replaced</button></div>;
      })}
    </div>
  );
}
