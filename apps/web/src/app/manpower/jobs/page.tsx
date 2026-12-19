'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerJobsPage() {
  const { db, activeFreelancerId, applyToRequirement } = useCrewx();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [minPay, setMinPay] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  const jobs = db.requirements.filter((r) => {
    const ev = db.events.find((e) => e.id === r.eventId);
    if (!ev || ev.status === 'completed' || ev.status === 'cancelled') return false;
    const matchQ = !search || r.jobRole.toLowerCase().includes(search.toLowerCase()) || ev.title.toLowerCase().includes(search.toLowerCase());
    const matchCity = !city || ev.city.toLowerCase().includes(city.toLowerCase());
    const matchPay = r.workerPayout >= minPay;
    return matchQ && matchCity && matchPay;
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black text-[#111111]">Find Event Jobs ({jobs.length})</h1>
        <p className="text-xs text-gray-500">100% agreed payout shown upfront. Zero subscription fees. Zero hidden deductions.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white p-3 rounded-2xl border border-gray-200">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search role or event..." className="px-3 py-2 rounded-xl border border-gray-300 text-sm" />
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (Chennai / Bengaluru)" className="px-3 py-2 rounded-xl border border-gray-300 text-sm" />
        <select value={minPay} onChange={(e) => setMinPay(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white">
          <option value={0}>Any payout</option>
          <option value={1200}>₹1,200+</option>
          <option value={1500}>₹1,500+</option>
          <option value={2000}>₹2,000+</option>
        </select>
      </div>
      {msg && <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs font-bold text-green-800">{msg}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {jobs.map((r) => {
          const ev = db.events.find((e) => e.id === r.eventId)!;
          const client = db.clients.find((c) => c.id === ev.clientId);
          const myApp = db.applications.find((a) => a.requirementId === r.id && a.freelancerId === activeFreelancerId && a.status !== 'withdrawn');
          return (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start gap-2">
                  <Link href={`/manpower/jobs/${r.id}`} className="font-black text-base text-[#111111] hover:text-[#FF6B2C]">{r.jobRole}</Link>
                  <span className="font-black text-base text-[#16A34A]">{formatInr(r.workerPayout)}</span>
                </div>
                <p className="text-xs font-semibold text-gray-700 mt-1">{ev.title} · {client?.companyName}</p>
                <p className="text-xs text-gray-500 mt-1">{ev.city} ({ev.venue}) · {ev.eventDate} · {ev.startTime}–{ev.endTime} ({r.shiftHours} hrs)</p>
                <p className="text-xs text-gray-500 mt-1">Vacancies: <strong>{Math.max(0, r.quantityRequired - r.quantitySelected)}</strong> · Food: {r.food ? 'Yes' : 'No'} · Transport: {r.transport ? 'Yes' : 'Self'}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <Link href={`/manpower/jobs/${r.id}`} className="text-xs font-bold text-gray-600 hover:text-[#111111]">View Details</Link>
                {myApp ? <StatusBadge status={myApp.status} /> : (
                  <button onClick={() => setMsg(applyToRequirement(r.id, activeFreelancerId).message)} className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Apply Now (Free)</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
