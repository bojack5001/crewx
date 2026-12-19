'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsVerificationsPage() {
  const { db, setFreelancerVerification, setClientVerification } = useCrewx();
  const pendingFl = db.freelancers.filter((f) => f.verificationStatus !== 'verified');
  const pendingCl = db.clients.filter((c) => c.verificationStatus !== 'verified');
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">Verification Queue</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2.5">
        <h2 className="font-bold">Pending Clients ({pendingCl.length})</h2>
        {pendingCl.map((c) => (<div key={c.id} className="p-3 rounded-xl bg-[#F7F8FA] flex justify-between items-center"><div><p className="font-bold text-sm">{c.companyName}</p><StatusBadge status={c.verificationStatus} /></div><button onClick={() => setClientVerification(c.id, 'verified')} className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Verify</button></div>))}
      </div>
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2.5">
        <h2 className="font-bold">Pending Crew ({pendingFl.length})</h2>
        {pendingFl.map((f) => (<div key={f.id} className="p-3 rounded-xl bg-[#F7F8FA] flex justify-between items-center"><div><p className="font-bold text-sm">{f.fullName} · {f.city}</p><StatusBadge status={f.verificationStatus} /></div><div className="flex gap-2"><button onClick={() => setFreelancerVerification(f.id, 'verified')} className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Verify</button><button onClick={() => setFreelancerVerification(f.id, 'rejected')} className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-bold">Reject</button></div></div>))}
      </div>
    </div>
  );
}
