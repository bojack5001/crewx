'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsAttendancePage() {
  const { db, verifyAttendance } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Attendance Verification</h1>
      {db.bookings.map((b) => {
        const fl = db.freelancers.find((f) => f.id === b.freelancerId);
        const ev = db.events.find((e) => e.id === b.eventId);
        return (
          <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap justify-between items-center gap-3">
            <div><p className="font-bold text-sm">{fl?.fullName} · {ev?.title}</p><p className="text-xs text-gray-500">OTP: <span className="font-mono">{b.checkInOtp}</span></p></div>
            <div className="flex items-center gap-2">
              <StatusBadge status={b.attendanceStatus} />
              <button onClick={() => verifyAttendance(b.id, 'verified')} className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Verify</button>
              <button onClick={() => verifyAttendance(b.id, 'late')} className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 text-xs font-bold">Late</button>
              <button onClick={() => verifyAttendance(b.id, 'absent')} className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-xs font-bold">Absent</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
