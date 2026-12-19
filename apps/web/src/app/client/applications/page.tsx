'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientApplicationsPage() {
  const { db, activeClientId, updateApplicationStatus } = useCrewx();
  const myEvents = db.events.filter((e) => e.clientId === activeClientId);
  const apps = db.applications.filter((a) => myEvents.some((e) => e.id === a.eventId));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Applications ({apps.length})</h1>
      <div className="space-y-2.5">
        {apps.map((a) => {
          const fl = db.freelancers.find((f) => f.id === a.freelancerId);
          const ev = db.events.find((e) => e.id === a.eventId);
          const req = db.requirements.find((r) => r.id === a.requirementId);
          return (
            <div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="font-bold text-sm">{fl?.fullName} <span className="text-xs text-gray-500">· {req?.jobRole}</span></p>
                <p className="text-xs text-gray-500">{ev?.title} · {fl?.city} · {fl?.experienceYears}y exp · ★ {fl?.ratingAvg}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                {a.status !== 'selected' && (
                  <>
                    <button onClick={() => updateApplicationStatus(a.id, 'shortlisted')} className="px-2.5 py-1 rounded-lg bg-[#FF6B2C] text-white text-xs font-bold">Shortlist</button>
                    <button onClick={() => updateApplicationStatus(a.id, 'selected')} className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Select</button>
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
