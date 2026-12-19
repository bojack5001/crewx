'use client';

import React, { use, useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsManpowerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db, setFreelancerVerification } = useCrewx();
  const f = db.freelancers.find((x) => x.id === id);
  const [notes, setNotes] = useState(f?.internalNotes ?? '');
  if (!f) return <div className="p-6 bg-white rounded-2xl">Worker not found.</div>;
  return (
    <div className="max-w-2xl bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <div className="flex justify-between"><div><h1 className="text-2xl font-black">{f.fullName}</h1><p className="text-xs text-gray-500">{f.city} · {f.phone} · {f.email}</p></div><StatusBadge status={f.verificationStatus} /></div>
      <p className="text-sm text-gray-700">{f.bio}</p>
      <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal Operations notes..." className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
      <div className="flex gap-2">
        <button onClick={() => setFreelancerVerification(f.id, 'verified', notes)} className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold">Approve Verification</button>
        <button onClick={() => setFreelancerVerification(f.id, 'rejected', notes)} className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-bold">Reject</button>
        <button onClick={() => setFreelancerVerification(f.id, 'suspended', notes)} className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold">Suspend</button>
      </div>
    </div>
  );
}
