'use client';

import React, { use } from 'react';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db, requestReplacement } = useCrewx();
  const b = db.bookings.find((x) => x.id === id);
  if (!b) return <div className="p-6 bg-white rounded-2xl">Booking not found.</div>;
  const ev = db.events.find((e) => e.id === b.eventId);
  const fl = db.freelancers.find((f) => f.id === b.freelancerId);
  const req = db.requirements.find((r) => r.id === b.requirementId);
  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
      <div className="flex justify-between"><h1 className="text-xl font-black">{b.bookingCode}</h1><StatusBadge status={b.status} /></div>
      <p className="text-sm"><strong>Event:</strong> {ev?.title} ({ev?.eventDate})</p>
      <p className="text-sm"><strong>Crew:</strong> {fl?.fullName} · {req?.jobRole}</p>
      <p className="text-sm"><strong>Agreed Worker Payout:</strong> {formatInr(b.agreedPayout)}</p>
      <p className="text-sm"><strong>Attendance:</strong> <StatusBadge status={b.attendanceStatus} /></p>
      <p className="text-xs text-gray-500">Reporting: {b.reportingLocation} at {b.reportingTime} · Coordinator: {b.coordinatorName}</p>
      {b.status !== 'completed' && b.status !== 'replacement_requested' && (
        <button onClick={() => requestReplacement(b.id)} className="px-4 py-2.5 rounded-xl bg-[#DC2626] text-white text-xs font-bold">Request Replacement Worker</button>
      )}
    </div>
  );
}
