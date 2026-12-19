'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsApplicationsPage() {
  const { db, updateApplicationStatus } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">All Applications ({db.applications.length})</h1>
      <div className="space-y-2">{db.applications.map((a) => {
        const fl = db.freelancers.find((f) => f.id === a.freelancerId);
        const ev = db.events.find((e) => e.id === a.eventId);
        const req = db.requirements.find((r) => r.id === a.requirementId);
        return (
          <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-3.5 flex flex-wrap justify-between items-center gap-2 text-sm">
            <div><strong>{fl?.fullName}</strong> · {req?.jobRole} · <span className="text-xs text-gray-500">{ev?.title}</span></div>
            <div className="flex items-center gap-2"><StatusBadge status={a.status} />{a.status !== 'selected' && <button onClick={() => updateApplicationStatus(a.id, 'shortlisted')} className="px-2.5 py-1 rounded-lg bg-[#FF6B2C] text-white text-xs font-bold">Shortlist</button>}</div>
          </div>
        );
      })}</div>
    </div>
  );
}
