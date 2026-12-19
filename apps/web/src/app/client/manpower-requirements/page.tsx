'use client';

import Link from 'next/link';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientRequirementsPage() {
  const { db, activeClientId } = useCrewx();
  const myEvents = db.events.filter((e) => e.clientId === activeClientId);
  const reqs = db.requirements.filter((r) => myEvents.some((e) => e.id === r.eventId));
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center"><h1 className="text-2xl font-black">Manpower Requirements</h1><Link href="/client/events/create" className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">+ Add Requirement</Link></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {reqs.map((r) => {
          const ev = myEvents.find((e) => e.id === r.eventId);
          return (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-4">
              <div className="flex justify-between"><p className="font-bold text-sm">{r.jobRole}</p><StatusBadge status={r.status} /></div>
              <p className="text-xs text-gray-500 mt-1">{ev?.title}</p>
              <p className="text-xs mt-2"><strong>{r.quantitySelected}</strong> selected / {r.quantityRequired} required · {formatInr(r.workerPayout)} / shift</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
