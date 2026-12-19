'use client';

import Link from 'next/link';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsRecruitmentIndexPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Recruitment Control Centre</h1>
      <p className="text-xs text-gray-500">Select an event to manage staffing shortages, shortlisting, and selections.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {db.events.map((ev) => {
          const reqs = db.requirements.filter((r) => r.eventId === ev.id);
          const reqSum = reqs.reduce((s, r) => s + r.quantityRequired, 0);
          const selSum = reqs.reduce((s, r) => s + r.quantitySelected, 0);
          return (
            <Link key={ev.id} href={`/operations/recruitment/${ev.id}`} className="block bg-white rounded-2xl border border-gray-200 p-5 hover:border-[#FF6B2C]">
              <div className="flex justify-between"><h3 className="font-bold text-sm">{ev.title}</h3><StatusBadge status={ev.status} /></div>
              <p className="text-xs text-gray-600 mt-2">{reqSum} required · <strong>{selSum} selected</strong> · <span className="text-[#FF6B2C] font-bold">{Math.max(0, reqSum - selSum)} remaining</span></p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
