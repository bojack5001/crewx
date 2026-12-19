'use client';

import React, { use } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db, setClientVerification } = useCrewx();
  const c = db.clients.find((x) => x.id === id);
  if (!c) return <div className="p-6 bg-white rounded-2xl">Client not found.</div>;
  const events = db.events.filter((e) => e.clientId === c.id);
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 flex justify-between items-start">
        <div><h1 className="text-2xl font-black">{c.companyName}</h1><p className="text-xs text-gray-500 mt-1">{c.contactPerson} · {c.contactPhone} · GSTIN: {c.gstin}</p><p className="text-xs text-gray-600 mt-2">{c.billingAddress}</p></div>
        <div className="flex flex-col items-end gap-2"><StatusBadge status={c.verificationStatus} />{c.verificationStatus !== 'verified' && <button onClick={() => setClientVerification(c.id, 'verified')} className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Approve Verification</button>}</div>
      </div>
      <div className="bg-white rounded-2xl border border-gray-200 p-5"><h2 className="font-bold mb-3">Client Events ({events.length})</h2>{events.map((e) => <div key={e.id} className="p-3 rounded-xl bg-[#F7F8FA] mb-2 flex justify-between text-sm"><span>{e.title} ({e.eventDate})</span><StatusBadge status={e.status} /></div>)}</div>
    </div>
  );
}
