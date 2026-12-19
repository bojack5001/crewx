'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { KpiCard, StatusBadge } from '@/components/ui';

export default function ManpowerEarningsPage() {
  const { db, activeFreelancerId } = useCrewx();
  const payouts = db.payouts.filter((p) => p.freelancerId === activeFreelancerId);
  const paid = payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
  const pending = payouts.filter((p) => p.status !== 'paid').reduce((s, p) => s + p.amount, 0);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Earnings (Zero Hidden Deductions)</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Total Paid" value={formatInr(paid)} />
        <KpiCard title="Pending / Processing" value={formatInr(pending)} />
        <KpiCard title="CREWX Deductions" value="₹0.00" hint="Always 100% agreed payout" />
      </div>
      <div className="space-y-2.5">{payouts.map((p) => (<div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{formatInr(p.amount)} · Ref: {p.reference}</p><p className="text-xs text-gray-500">Expected: {p.expectedDate}</p></div><StatusBadge status={p.status} /></div>))}</div>
    </div>
  );
}
