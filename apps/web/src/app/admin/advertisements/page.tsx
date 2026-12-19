'use client';

import { useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminAdsPage() {
  const { db, toggleAd, createAd } = useCrewx();
  const [title, setTitle] = useState('');
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Advertisement Campaigns</h1>
      <form onSubmit={(e) => { e.preventDefault(); if (!title) return; createAd({ title, placement: 'client_home', audience: 'all', startsAt: '2026-12-19', endsAt: '2027-01-19', isActive: true }); setTitle(''); }} className="bg-white rounded-2xl border border-gray-200 p-4 flex gap-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New campaign banner title..." className="flex-1 px-4 py-2 rounded-xl border border-gray-300 text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Launch</button>
      </form>
      {db.ads.map((a) => (<div key={a.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center"><div><p className="font-bold text-sm">{a.title}</p><p className="text-xs text-gray-500">{a.placement} · {a.impressions} impressions · {a.clicks} clicks</p></div><div className="flex gap-2 items-center"><StatusBadge status={a.isActive ? 'active' : 'suspended'} /><button onClick={() => toggleAd(a.id)} className="px-3 py-1 rounded-lg border text-xs font-bold">Toggle</button></div></div>))}
    </div>
  );
}
