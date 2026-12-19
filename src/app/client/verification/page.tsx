'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientVerificationPage() {
  const { db, activeClientId, setClientVerification } = useCrewx();
  const c = db.clients.find((x) => x.id === activeClientId) ?? db.clients[0];
  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <div className="flex justify-between items-center"><h1 className="text-xl font-black">Company Verification</h1><StatusBadge status={c.verificationStatus} /></div>
      <p className="text-xs text-gray-600">Documents are stored in private encrypted Supabase Storage buckets (`company-documents`) and accessed strictly via signed URLs.</p>
      <div className="p-4 rounded-xl bg-[#F7F8FA] border border-gray-200 text-xs">
        <p className="font-bold">GST Certificate ({c.gstin})</p>
        <p className="text-gray-500 mt-1">Status: {c.verificationStatus}</p>
      </div>
      {c.verificationStatus !== 'verified' && (
        <button onClick={() => setClientVerification(c.id, 'pending')} className="px-4 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Submit for Verification</button>
      )}
    </div>
  );
}
