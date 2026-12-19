'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientQuotationsPage() {
  const { db, activeClientId, approveQuotation } = useCrewx();
  const myEvents = db.events.filter((e) => e.clientId === activeClientId);
  const quotes = db.commissionSnapshots.filter((q) => myEvents.some((e) => e.id === q.eventId));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Quotations</h1>
      {quotes.map((q) => {
        const ev = myEvents.find((e) => e.id === q.eventId);
        return (
          <div key={q.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap justify-between items-center gap-4">
            <div className="text-sm">
              <p className="font-bold">{q.quotationNumber} · {ev?.title}</p>
              <p className="text-xs text-gray-600 mt-1">Worker Payout: {formatInr(q.workerPayoutTotal)} · CREWX Service Fee: {formatInr(q.crewxCommission)} · GST: {formatInr(q.taxAmount)}</p>
              <p className="font-black text-[#FF6B2C] mt-1">Grand Total: {formatInr(q.grandTotal)} (Advance: {formatInr(q.advanceAmount)})</p>
            </div>
            {q.status === 'sent' ? <button onClick={() => approveQuotation(q.id)} className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Approve</button> : <StatusBadge status={q.status} />}
          </div>
        );
      })}
    </div>
  );
}
