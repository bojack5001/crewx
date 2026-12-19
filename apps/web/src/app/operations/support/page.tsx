'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsSupportPage() {
  const { db, updateTicket } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Operations Support Desk ({db.tickets.length})</h1>
      {db.tickets.map((t) => (
        <div key={t.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap justify-between items-center gap-3">
          <div><p className="font-bold text-sm">{t.ticketNumber} · {t.subject}</p><p className="text-xs text-gray-600">{t.createdByName} — {t.description}</p></div>
          <div className="flex items-center gap-2">
            <StatusBadge status={t.priority} /><StatusBadge status={t.status} />
            {t.status !== 'resolved' && <button onClick={() => updateTicket(t.id, { status: 'resolved', resolutionNotes: 'Resolved by Operations.' })} className="px-3 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Resolve</button>}
            {t.status !== 'escalated' && <button onClick={() => updateTicket(t.id, { status: 'escalated' })} className="px-3 py-1 rounded-lg border border-red-200 text-red-700 text-xs font-bold">Escalate</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
