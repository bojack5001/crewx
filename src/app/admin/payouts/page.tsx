'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminPayoutsPage() {
  const { db, updatePayoutStatus } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Worker Payouts ({db.payouts.length})</h1>
      <p className="text-xs text-gray-500">Zero hidden commission deductions. Payouts require attendance verification and payment-provider confirmation before settlement.</p>
      <div className="bg-white rounded-2xl border border-gray-200 p-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-gray-500"><th className="py-2">Crew</th><th className="py-2">Amount</th><th className="py-2">Ref</th><th className="py-2">Status</th><th className="py-2 text-right">Actions</th></tr></thead>
          <tbody className="divide-y">{db.payouts.map((po) => {
            const fl = db.freelancers.find((f) => f.id === po.freelancerId);
            return (
              <tr key={po.id}>
                <td className="py-2.5 font-bold">{fl?.fullName}</td>
                <td className="py-2.5 font-bold text-[#16A34A]">{formatInr(po.amount)}</td>
                <td className="py-2.5 font-mono text-xs">{po.reference}</td>
                <td className="py-2.5"><StatusBadge status={po.status} /></td>
                <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                  {po.status !== 'paid' && <button onClick={() => updatePayoutStatus(po.id, 'approved')} className="px-2 py-1 rounded bg-blue-600 text-white text-xs font-bold">Approve</button>}
                  {po.status === 'approved' && <button onClick={() => updatePayoutStatus(po.id, 'processing')} className="px-2 py-1 rounded bg-[#FF6B2C] text-white text-xs font-bold">Process</button>}
                  {po.status === 'processing' && <button onClick={() => updatePayoutStatus(po.id, 'paid', 'Manual verified demo settlement')} className="px-2 py-1 rounded bg-[#16A34A] text-white text-xs font-bold">Mark Paid</button>}
                  {po.status !== 'paid' && <button onClick={() => updatePayoutStatus(po.id, 'on_hold', 'Held for review')} className="px-2 py-1 rounded border border-gray-300 text-xs font-bold">Hold</button>}
                </td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </div>
  );
}
