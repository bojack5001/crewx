'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminCommissionHistoryPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">Immutable Commission Snapshots & History</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-gray-500"><th className="py-2">Quotation</th><th className="py-2">Rate</th><th className="py-2">Worker Payout</th><th className="py-2">CREWX Fee</th><th className="py-2">Total</th><th className="py-2">Status</th></tr></thead>
          <tbody className="divide-y">{db.commissionSnapshots.map((s) => (<tr key={s.id}><td className="py-2.5 font-mono text-xs">{s.quotationNumber}</td><td className="py-2.5 font-black text-[#FF6B2C]">{s.commissionPercent}%</td><td className="py-2.5">{formatInr(s.workerPayoutTotal)}</td><td className="py-2.5 font-bold">{formatInr(s.crewxCommission)}</td><td className="py-2.5 font-bold">{formatInr(s.grandTotal)}</td><td className="py-2.5"><StatusBadge status={s.status} /></td></tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
