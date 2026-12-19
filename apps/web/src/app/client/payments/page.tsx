'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientPaymentsPage() {
  const { db, activeClientId } = useCrewx();
  const payments = db.payments.filter((p) => p.clientId === activeClientId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Payments & Balances</h1>
      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">Test / Demo Mode: No live payment gateway is charged until production split-settlement onboarding is completed.</p>
      {payments.map((p) => (
        <div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap justify-between items-center gap-3">
          <div><p className="font-bold text-sm">{p.quotationNumber} ({p.type.toUpperCase()})</p><p className="text-xs text-gray-600">Due: {formatInr(p.amountDue)} · Paid: {formatInr(p.amountPaid)} · Balance: {formatInr(Math.max(0, p.amountDue - p.amountPaid))}</p></div>
          <StatusBadge status={p.status} />
        </div>
      ))}
    </div>
  );
}
