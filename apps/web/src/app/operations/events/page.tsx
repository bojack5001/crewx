'use client';

import Link from 'next/link';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsEventsPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">All Events ({db.events.length})</h1>
      <div className="space-y-3">
        {db.events.map((ev) => {
          const reqs = db.requirements.filter((r) => r.eventId === ev.id);
          const reqSum = reqs.reduce((s, r) => s + r.quantityRequired, 0);
          const selSum = reqs.reduce((s, r) => s + r.quantitySelected, 0);
          return (
            <div key={ev.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap justify-between items-center gap-3">
              <div><Link href={`/operations/events/${ev.id}`} className="font-bold text-base hover:text-[#FF6B2C]">{ev.title}</Link><p className="text-xs text-gray-500 mt-1">{ev.eventDate} · {ev.venue}, {ev.city} · Staffed: <strong>{selSum}/{reqSum}</strong></p></div>
              <div className="flex items-center gap-2"><StatusBadge status={ev.status} /><Link href={`/operations/recruitment/${ev.id}`} className="px-3 py-1.5 rounded-lg bg-[#FF6B2C] text-white text-xs font-bold">Recruitment Centre</Link></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
