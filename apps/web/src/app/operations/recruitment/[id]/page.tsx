'use client';

import React, { use } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsRecruitmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db, updateApplicationStatus } = useCrewx();
  const ev = db.events.find((e) => e.id === id);
  if (!ev) return <div className="p-6 bg-white rounded-2xl">Event not found.</div>;
  const client = db.clients.find((c) => c.id === ev.clientId);
  const reqs = db.requirements.filter((r) => r.eventId === ev.id);
  const apps = db.applications.filter((a) => a.eventId === ev.id);

  return (
    <div className="space-y-6">
      <div className="bg-[#111111] text-white rounded-2xl p-6">
        <div className="flex justify-between items-start"><h1 className="text-2xl font-black">{ev.title}</h1><StatusBadge status={ev.status} /></div>
        <p className="text-xs text-gray-300 mt-1">Client: {client?.companyName} · {ev.eventDate} · {ev.venue}, {ev.city} · Mode: {ev.recruitmentMode.replace('_', ' ')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reqs.map((r) => {
          const rem = Math.max(0, r.quantityRequired - r.quantitySelected);
          const pct = Math.min(100, Math.round((r.quantitySelected / r.quantityRequired) * 100));
          return (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex justify-between items-center"><h3 className="font-bold text-sm">{r.jobRole}</h3><StatusBadge status={rem === 0 ? 'verified' : 'recruiting'} label={rem === 0 ? 'Fully Staffed' : `${rem} Remaining`} /></div>
              <p className="text-xs text-gray-600 mt-2"><strong>{r.quantityRequired}</strong> required · <strong>{r.quantitySelected}</strong> selected · <strong>{rem}</strong> remaining</p>
              <div className="h-2 bg-gray-100 rounded-full mt-3 overflow-hidden"><div className="h-full bg-[#FF6B2C]" style={{ width: `${pct}%` }} /></div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
        <h2 className="font-bold text-lg">Candidate Queue ({apps.length})</h2>
        {apps.map((a) => {
          const fl = db.freelancers.find((f) => f.id === a.freelancerId);
          const req = reqs.find((r) => r.id === a.requirementId);
          return (
            <div key={a.id} className="p-3.5 rounded-xl bg-[#F7F8FA] flex flex-wrap justify-between items-center gap-3">
              <div><p className="font-bold text-sm">{fl?.fullName} <span className="text-xs text-gray-500">· {req?.jobRole}</span></p><p className="text-xs text-gray-500">{fl?.city} · {fl?.experienceYears}y exp · ★ {fl?.ratingAvg} · {fl?.verificationStatus}</p></div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                {a.status !== 'selected' && (
                  <>
                    <button onClick={() => updateApplicationStatus(a.id, 'shortlisted')} className="px-2.5 py-1 rounded-lg bg-[#FF6B2C] text-white text-xs font-bold">Shortlist</button>
                    <button onClick={() => updateApplicationStatus(a.id, 'selected')} className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Select & Book</button>
                    <button onClick={() => updateApplicationStatus(a.id, 'rejected')} className="px-2.5 py-1 rounded-lg border border-gray-300 text-xs font-bold">Reject</button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
