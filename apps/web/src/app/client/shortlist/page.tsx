'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientShortlistPage() {
  const { db, updateApplicationStatus } = useCrewx();
  const shortlisted = db.applications.filter((a) => a.status === 'shortlisted');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Shortlisted Candidates ({shortlisted.length})</h1>
      <div className="space-y-2.5">
        {shortlisted.map((a) => {
          const fl = db.freelancers.find((f) => f.id === a.freelancerId);
          const ev = db.events.find((e) => e.id === a.eventId);
          const req = db.requirements.find((r) => r.id === a.requirementId);
          return (
            <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap justify-between items-center gap-3">
              <div><p className="font-bold text-sm">{fl?.fullName} · {req?.jobRole}</p><p className="text-xs text-gray-500">{ev?.title}</p></div>
              <div className="flex gap-2 items-center"><StatusBadge status={a.status} /><button onClick={() => updateApplicationStatus(a.id, 'selected')} className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Confirm & Book</button></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
