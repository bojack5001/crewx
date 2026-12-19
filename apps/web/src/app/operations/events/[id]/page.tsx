'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db } = useCrewx();
  const ev = db.events.find((e) => e.id === id);
  if (!ev) return <div className="p-6 bg-white rounded-2xl">Event not found.</div>;
  const reqs = db.requirements.filter((r) => r.eventId === ev.id);
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 flex justify-between items-start">
        <div><h1 className="text-2xl font-black">{ev.title}</h1><p className="text-xs text-gray-500 mt-1">{ev.eventDate} ({ev.startTime}–{ev.endTime}) · {ev.venue}, {ev.city}</p></div>
        <Link href={`/operations/recruitment/${ev.id}`} className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Open Recruitment Centre</Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {reqs.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-4">
            <div className="flex justify-between"><p className="font-bold text-sm">{r.jobRole}</p><StatusBadge status={r.status} /></div>
            <p className="text-xs text-gray-600 mt-2">{r.quantityRequired} required · <strong>{r.quantitySelected} selected</strong> · {Math.max(0, r.quantityRequired - r.quantitySelected)} remaining</p>
          </div>
        ))}
      </div>
    </div>
  );
}
