'use client';

import { useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';

export default function ClientCompanyPage() {
  const { db, activeClientId, updateClientProfile } = useCrewx();
  const c = db.clients.find((x) => x.id === activeClientId) ?? db.clients[0];
  const [companyName, setCompanyName] = useState(c.companyName);
  const [gstin, setGstin] = useState(c.gstin);
  const [address, setAddress] = useState(c.billingAddress);
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <h1 className="text-xl font-black text-[#111111]">Company Profile</h1>
      {saved && <p className="text-xs font-bold text-green-700 bg-green-50 p-2.5 rounded-lg">Company profile updated.</p>}
      <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <input value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="GSTIN" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <button onClick={() => { updateClientProfile(c.id, { companyName, gstin, billingAddress: address }); setSaved(true); }} className="px-5 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Save Company Profile</button>
    </div>
  );
}
