'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminManpowerPage() {
  const { db, setFreelancerVerification } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Manpower ({db.freelancers.length})</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{db.freelancers.map((f) => (<div key={f.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{f.fullName}</p><p className="text-xs text-gray-500">{f.city} · ★ {f.ratingAvg}</p></div><div className="flex gap-2 items-center"><StatusBadge status={f.verificationStatus} />{f.verificationStatus !== 'verified' && <button onClick={() => setFreelancerVerification(f.id, 'verified')} className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Verify</button>}</div></div>))}</div>
    </div>
  );
}
