'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsDeploymentPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Deployment Coordinator</h1>
      {db.bookings.map((b) => {
        const ev = db.events.find((e) => e.id === b.eventId);
        const fl = db.freelancers.find((f) => f.id === b.freelancerId);
        return <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{fl?.fullName} → {ev?.title}</p><p className="text-xs text-gray-500">Report: {b.reportingLocation} @ {b.reportingTime} · Lead: {b.coordinatorName} · OTP: <span className="font-mono font-bold">{b.checkInOtp}</span></p></div><StatusBadge status={b.attendanceStatus} /></div>;
      })}
    </div>
  );
}
