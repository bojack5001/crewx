'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db, approveQuotation, updateApplicationStatus } = useCrewx();
  const ev = db.events.find((e) => e.id === id);
  if (!ev) return <div className="p-6 bg-white rounded-2xl">Event not found.</div>;

  const reqs = db.requirements.filter((r) => r.eventId === ev.id);
  const quote = db.commissionSnapshots.find((q) => q.eventId === ev.id);
  const apps = db.applications.filter((a) => a.eventId === ev.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <div className="flex items-center gap-2"><h1 className="text-2xl font-black text-[#111111]">{ev.title}</h1><StatusBadge status={ev.status} /></div>
          <p className="text-xs text-gray-500 mt-1">{ev.eventDate} ({ev.startTime}–{ev.endTime}) · {ev.venue}, {ev.city}</p>
        </div>
        <Link href={`/client/events/${ev.id}/edit`} className="px-4 py-2 rounded-xl border border-gray-300 bg-white text-xs font-bold">Edit Event</Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-bold text-[#111111] mb-3">Manpower Progress</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {reqs.map((r) => {
            const rem = Math.max(0, r.quantityRequired - r.quantitySelected);
            return (
              <div key={r.id} className="p-4 rounded-xl bg-[#F7F8FA] border border-gray-200">
                <p className="font-bold text-sm">{r.jobRole}</p>
                <p className="text-xs text-gray-600 mt-1">{r.quantityRequired} required · <strong>{r.quantitySelected} selected</strong> · {rem} remaining</p>
                <p className="text-xs font-bold text-[#16A34A] mt-1">{formatInr(r.workerPayout)} / worker</p>
              </div>
            );
          })}
        </div>
      </div>

      {quote && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap justify-between items-center gap-4">
          <div className="text-sm space-y-1">
            <p className="font-bold text-[#111111]">Quotation {quote.quotationNumber}</p>
            <p className="text-xs text-gray-600">Worker Payouts: {formatInr(quote.workerPayoutTotal)} · Platform Fee: {formatInr(quote.crewxCommission)} · GST: {formatInr(quote.taxAmount)}</p>
            <p className="font-black text-[#FF6B2C]">Total: {formatInr(quote.grandTotal)}</p>
          </div>
          {quote.status === 'sent' ? (
            <button onClick={() => approveQuotation(quote.id)} className="px-4 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Approve Quotation</button>
          ) : (
            <StatusBadge status={quote.status} />
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-bold text-[#111111] mb-3">Applicants ({apps.length})</h2>
        <div className="space-y-2.5">
          {apps.slice(0, 12).map((a) => {
            const fl = db.freelancers.find((f) => f.id === a.freelancerId);
            const req = reqs.find((r) => r.id === a.requirementId);
            return (
              <div key={a.id} className="p-3 rounded-xl bg-[#F7F8FA] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-sm">{fl?.fullName} <span className="text-xs font-normal text-gray-500">· {req?.jobRole}</span></p>
                  <p className="text-xs text-gray-500">{fl?.city} · {fl?.experienceYears}y exp · ★ {fl?.ratingAvg}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  {a.status !== 'selected' && (
                    <>
                      <button onClick={() => updateApplicationStatus(a.id, 'shortlisted')} className="px-2.5 py-1 rounded-lg bg-[#FF6B2C] text-white text-xs font-bold">Shortlist</button>
                      <button onClick={() => updateApplicationStatus(a.id, 'selected')} className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Select</button>
                      <button onClick={() => updateApplicationStatus(a.id, 'rejected')} className="px-2.5 py-1 rounded-lg border border-gray-300 text-xs font-bold">Reject</button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
