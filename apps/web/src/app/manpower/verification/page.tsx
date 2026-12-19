'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerVerificationPage() {
  const { db, activeFreelancerId, setFreelancerVerification } = useCrewx();
  const fl = db.freelancers.find((f) => f.id === activeFreelancerId) ?? db.freelancers[0];
  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <div className="flex justify-between"><h1 className="text-xl font-black">Identity Verification</h1><StatusBadge status={fl.verificationStatus} /></div>
      <p className="text-xs text-gray-600">All identity documents are stored in private encrypted Supabase buckets (`freelancer-documents`) and never shared with clients.</p>
      {fl.verificationStatus !== 'verified' && <button onClick={() => setFreelancerVerification(fl.id, 'pending', 'Submitted by freelancer')} className="px-4 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Submit Verification</button>}
    </div>
  );
}
