'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { KpiCard } from '@/components/ui';

export default function AdminFinancePage() {
  const { db } = useCrewx();
  const collected = db.payments.reduce((s, p) => s + p.amountPaid, 0);
  const workerObligation = db.commissionSnapshots.reduce((s, q) => s + q.workerPayoutTotal, 0);
  const revenue = db.commissionSnapshots.reduce((s, q) => s + q.crewxCommission, 0);
  const taxes = db.commissionSnapshots.reduce((s, q) => s + q.taxAmount, 0);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Finance Management & Ledger Separation</h1>
      <p className="text-xs text-gray-500">Client collections are strictly separated from worker payout liabilities, CREWX revenue, and tax liabilities.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Client Money Received" value={formatInr(collected)} />
        <KpiCard title="Worker Payout Obligations" value={formatInr(workerObligation)} />
        <KpiCard title="CREWX Platform Revenue" value={formatInr(revenue)} />
        <KpiCard title="GST Tax Liability" value={formatInr(taxes)} />
      </div>
    </div>
  );
}
