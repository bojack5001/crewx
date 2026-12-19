'use client';

import { useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientCandidatesPage() {
  const { db } = useCrewx();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const filtered = db.freelancers.filter(
    (f) =>
      (!search || f.fullName.toLowerCase().includes(search.toLowerCase()) || f.skills.some((s) => s.toLowerCase().includes(search.toLowerCase()))) &&
      (!city || f.city.toLowerCase().includes(city.toLowerCase()))
  );
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Find Verified Crew ({filtered.length})</h1>
      <div className="flex gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skill or name..." className="flex-1 px-4 py-2 rounded-xl border border-gray-300 bg-white text-sm" />
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (Chennai / Bengaluru)" className="w-48 px-4 py-2 rounded-xl border border-gray-300 bg-white text-sm" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((f) => (
          <div key={f.id} className="bg-white rounded-2xl border border-gray-200 p-4">
            <div className="flex justify-between items-start"><p className="font-bold text-sm">{f.fullName}</p><StatusBadge status={f.verificationStatus} /></div>
            <p className="text-xs text-gray-500 mt-1">{f.city} · {f.experienceYears}y exp · ★ {f.ratingAvg} · {f.completedEvents} events</p>
            <div className="flex flex-wrap gap-1 mt-2">{f.skills.map((s) => <span key={s} className="px-2 py-0.5 rounded bg-gray-100 text-[11px] font-medium">{s}</span>)}</div>
            <p className="text-[11px] text-gray-500 mt-2">Languages: {f.languages.join(', ')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
