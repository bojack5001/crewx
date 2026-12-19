'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerShortlistedPage() {
  const { db, activeFreelancerId } = useCrewx();
  const list = db.applications.filter((a) => a.freelancerId === activeFreelancerId && (a.status === 'shortlisted' || a.status === 'selected'));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Shortlisted & Selected</h1>
      {list.length === 0 ? <div className="bg-white rounded-2xl p-6 text-sm text-gray-500">No shortlisted jobs yet.</div> : list.map((a) => {
        const ev = db.events.find((e) => e.id === a.eventId);
        const req = db.requirements.find((r) => r.id === a.requirementId);
        return (
          <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center">
            <div><p className="font-bold text-sm">{req?.jobRole}</p><p className="text-xs text-gray-500">{ev?.title}</p></div>
            <StatusBadge status={a.status} />
          </div>
        );
      })}
    </div>
  );
}
