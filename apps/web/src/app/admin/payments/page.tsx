'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminPaymentsPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Client Transactions ({db.payments.length})</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-gray-500"><th className="py-2">Quote</th><th className="py-2">Mode</th><th className="py-2">Due</th><th className="py-2">Paid</th><th className="py-2">Status</th></tr></thead>
          <tbody className="divide-y">{db.payments.map((p) => (<tr key={p.id}><td className="py-2.5 font-mono text-xs">{p.quotationNumber}</td><td className="py-2.5 text-xs">{p.mode}</td><td className="py-2.5">{formatInr(p.amountDue)}</td><td className="py-2.5 font-bold">{formatInr(p.amountPaid)}</td><td className="py-2.5"><StatusBadge status={p.status} /></td></tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
