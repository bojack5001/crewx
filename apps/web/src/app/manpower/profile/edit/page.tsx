'use client';

import { useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';

export default function ManpowerEditProfilePage() {
  const { db, activeFreelancerId, updateFreelancerProfile } = useCrewx();
  const fl = db.freelancers.find((f) => f.id === activeFreelancerId) ?? db.freelancers[0];
  const [fullName, setFullName] = useState(fl.fullName);
  const [city, setCity] = useState(fl.city);
  const [upiId, setUpiId] = useState(fl.upiId);
  const [skills, setSkills] = useState(fl.skills.join(', '));
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <h1 className="text-xl font-black">Edit Crew Profile</h1>
      {saved && <p className="text-xs font-bold text-green-700 bg-green-50 p-2.5 rounded-lg">Profile saved.</p>}
      <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="UPI ID" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Skills (comma separated)" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <button onClick={() => { updateFreelancerProfile(fl.id, { fullName, city, upiId, skills: skills.split(',').map((s) => s.trim()).filter(Boolean) }); setSaved(true); }} className="px-5 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Save Profile</button>
    </div>
  );
}
