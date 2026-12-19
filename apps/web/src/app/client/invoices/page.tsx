'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientInvoicesPage() {
  const { db, activeClientId } = useCrewx();
  const payments = db.payments.filter((p) => p.clientId === activeClientId);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Invoices</h1>
      {payments.map((p, i) => (
        <div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex justify-between items-center">
          <div><p className="font-bold text-sm">INV-2026-000{i + 1} · {p.quotationNumber}</p><p className="text-xs text-gray-500">Total: {formatInr(p.amountDue)} · Paid: {formatInr(p.amountPaid)}</p></div>
          <div className="flex items-center gap-2"><StatusBadge status={p.status} /><button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-bold">Print / PDF</button></div>
        </div>
      ))}
    </div>
  );
}
