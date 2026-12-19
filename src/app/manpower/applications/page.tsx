'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerApplicationsPage() {
  const { db, activeFreelancerId, updateApplicationStatus } = useCrewx();
  const apps = db.applications.filter((a) => a.freelancerId === activeFreelancerId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">My Applications ({apps.length})</h1>
      {apps.map((a) => {
        const ev = db.events.find((e) => e.id === a.eventId);
        const req = db.requirements.find((r) => r.id === a.requirementId);
        return (
          <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap justify-between items-center gap-3">
            <div><p className="font-bold text-sm">{req?.jobRole} · {ev?.title}</p><p className="text-xs text-gray-500">{ev?.eventDate} · {ev?.city}</p></div>
            <div className="flex items-center gap-2">
              <StatusBadge status={a.status} />
              {['applied', 'under_review', 'shortlisted'].includes(a.status) && (
                <button onClick={() => updateApplicationStatus(a.id, 'withdrawn')} className="px-3 py-1 rounded-lg border border-gray-300 text-xs font-bold">Withdraw</button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
