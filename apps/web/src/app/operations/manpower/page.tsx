'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsManpowerPage() {
  const { db, setFreelancerVerification } = useCrewx();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const filtered = db.freelancers.filter(
    (f) => (!search || f.fullName.toLowerCase().includes(search.toLowerCase()) || f.skills.some((s) => s.toLowerCase().includes(search.toLowerCase()))) && (!city || f.city.toLowerCase().includes(city.toLowerCase()))
  );
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Manpower Directory ({filtered.length})</h1>
      <div className="flex gap-2"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skill or name..." className="flex-1 px-4 py-2 rounded-xl border border-gray-300 bg-white text-sm" /><input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="w-40 px-4 py-2 rounded-xl border border-gray-300 bg-white text-sm" /></div>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b bg-gray-50 text-xs uppercase text-gray-500"><th className="p-3.5">Crew Member</th><th className="p-3.5">City / Exp</th><th className="p-3.5">Skills</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Actions</th></tr></thead>
          <tbody className="divide-y">
            {filtered.map((f) => (
              <tr key={f.id}>
                <td className="p-3.5 font-bold"><Link href={`/operations/manpower/${f.id}`} className="hover:text-[#FF6B2C]">{f.fullName}</Link></td>
                <td className="p-3.5 text-xs">{f.city} · {f.experienceYears}y · ★ {f.ratingAvg}</td>
                <td className="p-3.5 text-xs">{f.skills.slice(0, 2).join(', ')}</td>
                <td className="p-3.5"><StatusBadge status={f.verificationStatus} /></td>
                <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                  {f.verificationStatus !== 'verified' && <button onClick={() => setFreelancerVerification(f.id, 'verified')} className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Verify</button>}
                  <Link href={`/operations/manpower/${f.id}`} className="px-2.5 py-1 rounded-lg border border-gray-300 text-xs font-bold">Profile</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
