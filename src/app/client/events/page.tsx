'use client';

import Link from 'next/link';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientEventsListPage() {
  const { db, activeClientId } = useCrewx();
  const events = db.events.filter((e) => e.clientId === activeClientId);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-[#111111]">My Events ({events.length})</h1>
        <Link href="/client/events/create" className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">+ Create Event</Link>
      </div>
      <div className="space-y-3">
        {events.map((ev) => {
          const reqs = db.requirements.filter((r) => r.eventId === ev.id);
          const totalReq = reqs.reduce((s, r) => s + r.quantityRequired, 0);
          const totalSel = reqs.reduce((s, r) => s + r.quantitySelected, 0);
          return (
            <Link key={ev.id} href={`/client/events/${ev.id}`} className="block bg-white rounded-2xl border border-gray-200 p-5 hover:border-[#FF6B2C] transition-colors">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h3 className="font-bold text-[#111111]">{ev.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">{ev.eventDate} · {ev.venue}, {ev.city} · Staffed: <strong>{totalSel}/{totalReq}</strong></p>
                </div>
                <StatusBadge status={ev.status} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
