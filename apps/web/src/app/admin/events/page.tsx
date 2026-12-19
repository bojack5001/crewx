'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminEventsPage() {
  const { db, updateEvent } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Event Moderation ({db.events.length})</h1>
      {db.events.map((e) => (
        <div key={e.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap justify-between items-center gap-2">
          <div><p className="font-bold text-sm">{e.title}</p><p className="text-xs text-gray-500">{e.city} · {e.eventDate}</p></div>
          <div className="flex items-center gap-2"><StatusBadge status={e.status} /><select value={e.status} onChange={(ev) => updateEvent(e.id, { status: ev.target.value as typeof e.status })} className="px-2 py-1 rounded-lg border text-xs bg-white"><option value="pending_quotation">Pending Quote</option><option value="recruiting">Recruiting</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div>
        </div>
      ))}
    </div>
  );
}
