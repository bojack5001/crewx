'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminSupportPage() {
  const { db, updateTicket } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Admin Support & Escalations</h1>
      {db.tickets.map((t) => (<div key={t.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{t.ticketNumber} · {t.subject}</p><p className="text-xs text-gray-500">{t.createdByName}</p></div><div className="flex gap-2 items-center"><StatusBadge status={t.status} />{t.status !== 'resolved' && <button onClick={() => updateTicket(t.id, { status: 'resolved' })} className="px-3 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Resolve</button>}</div></div>))}
    </div>
  );
}
