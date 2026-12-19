'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerPayoutsPage() {
  const { db, activeFreelancerId } = useCrewx();
  const payouts = db.payouts.filter((p) => p.freelancerId === activeFreelancerId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Payout History</h1>
      {payouts.map((p) => (
        <div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center">
          <div><p className="font-bold text-sm">{formatInr(p.amount)} · Deductions: ₹0.00</p><p className="text-xs text-gray-500">Ref: {p.reference} · Date: {p.paidAt ? p.paidAt.slice(0, 10) : p.expectedDate}</p></div>
          <StatusBadge status={p.status} />
        </div>
      ))}
    </div>
  );
}
