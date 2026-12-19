'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsShortlistingPage() {
  const { db, updateApplicationStatus } = useCrewx();
  const list = db.applications.filter((a) => a.status === 'shortlisted');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Shortlisted Queue ({list.length})</h1>
      {list.map((a) => {
        const fl = db.freelancers.find((f) => f.id === a.freelancerId);
        const ev = db.events.find((e) => e.id === a.eventId);
        return (
          <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center">
            <div><p className="font-bold text-sm">{fl?.fullName}</p><p className="text-xs text-gray-500">{ev?.title}</p></div>
            <div className="flex items-center gap-2"><StatusBadge status={a.status} /><button onClick={() => updateApplicationStatus(a.id, 'selected')} className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Confirm Selection</button></div>
          </div>
        );
      })}
    </div>
  );
}
