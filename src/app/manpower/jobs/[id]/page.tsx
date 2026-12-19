'use client';

import React, { use, useState } from 'react';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db, activeFreelancerId, applyToRequirement } = useCrewx();
  const [msg, setMsg] = useState<string | null>(null);
  const req = db.requirements.find((r) => r.id === id);
  if (!req) return <div className="p-6 bg-white rounded-2xl">Job not found.</div>;
  const ev = db.events.find((e) => e.id === req.eventId)!;
  const myApp = db.applications.find((a) => a.requirementId === req.id && a.freelancerId === activeFreelancerId && a.status !== 'withdrawn');

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <div className="flex justify-between items-start"><h1 className="text-2xl font-black text-[#111111]">{req.jobRole}</h1><span className="text-2xl font-black text-[#16A34A]">{formatInr(req.workerPayout)}</span></div>
      <p className="text-sm font-semibold text-gray-700">{ev.title} — {ev.venue}, {ev.city}</p>
      <div className="grid grid-cols-2 gap-3 text-xs bg-[#F7F8FA] p-4 rounded-xl">
        <div><strong>Date:</strong> {ev.eventDate}</div>
        <div><strong>Shift:</strong> {ev.startTime}–{ev.endTime} ({req.shiftHours}h)</div>
        <div><strong>Food:</strong> {req.food ? 'Provided' : 'Self'}</div>
        <div><strong>Transport:</strong> {req.transport ? 'Provided' : 'Self'}</div>
        <div><strong>Dress Code:</strong> {req.dressCode}</div>
        <div><strong>Experience:</strong> {req.experienceYears}+ years</div>
      </div>
      <p className="text-sm text-gray-600"><strong>Instructions:</strong> {req.instructions}</p>
      {msg && <p className="text-xs font-bold text-green-700 bg-green-50 p-3 rounded-xl">{msg}</p>}
      {myApp ? <StatusBadge status={myApp.status} /> : (
        <button onClick={() => setMsg(applyToRequirement(req.id, activeFreelancerId).message)} className="w-full py-3 rounded-xl bg-[#FF6B2C] text-white font-bold text-sm">Apply Now (Zero Hidden Deductions)</button>
      )}
    </div>
  );
}
