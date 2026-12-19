'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminClientsPage() {
  const { db, setClientVerification } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Clients ({db.clients.length})</h1>
      {db.clients.map((c) => (
        <div key={c.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center">
          <div><p className="font-bold text-sm">{c.companyName}</p><p className="text-xs text-gray-500">{c.city} · GSTIN: {c.gstin}</p></div>
          <div className="flex gap-2 items-center"><StatusBadge status={c.verificationStatus} />{c.verificationStatus !== 'verified' && <button onClick={() => setClientVerification(c.id, 'verified')} className="px-3 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Verify</button>}</div>
        </div>
      ))}
    </div>
  );
}
