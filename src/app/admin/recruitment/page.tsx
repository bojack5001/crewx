'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminRecruitmentPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Platform Recruitment Overview</h1>
      {db.requirements.map((r) => {
        const ev = db.events.find((e) => e.id === r.eventId);
        return <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{r.jobRole} · {ev?.title}</p><p className="text-xs text-gray-500">{r.quantitySelected}/{r.quantityRequired} selected</p></div><StatusBadge status={r.status} /></div>;
      })}
    </div>
  );
}
