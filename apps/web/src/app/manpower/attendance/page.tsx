'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';
import Link from 'next/link';

export default function ManpowerAttendancePage() {
  const { db, activeFreelancerId } = useCrewx();
  const list = db.bookings.filter((b) => b.freelancerId === activeFreelancerId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Attendance & Check-In</h1>
      {list.map((b) => (
        <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center">
          <div><p className="font-bold text-sm">{b.bookingCode} · OTP: <span className="font-mono">{b.checkInOtp}</span></p><p className="text-xs text-gray-500">{b.reportingLocation} at {b.reportingTime}</p></div>
          <div className="flex items-center gap-2"><StatusBadge status={b.attendanceStatus} /><Link href={`/manpower/bookings/${b.id}`} className="px-3 py-1.5 rounded-lg bg-[#FF6B2C] text-white text-xs font-bold">Open</Link></div>
        </div>
      ))}
    </div>
  );
}
