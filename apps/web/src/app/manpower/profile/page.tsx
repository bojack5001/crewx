'use client';

import Link from 'next/link';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerProfilePage() {
  const { db, activeFreelancerId } = useCrewx();
  const fl = db.freelancers.find((f) => f.id === activeFreelancerId) ?? db.freelancers[0];
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex justify-between"><div><h1 className="text-xl font-black">{fl.fullName}</h1><p className="text-xs text-gray-500">{fl.city} · {fl.experienceYears}y exp · ★ {fl.ratingAvg}</p></div><StatusBadge status={fl.verificationStatus} /></div>
        <div className="flex flex-wrap gap-1.5 mt-3">{fl.skills.map((s) => <span key={s} className="px-2.5 py-1 rounded-lg bg-[#FFF2EC] text-[#FF6B2C] text-xs font-bold">{s}</span>)}</div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-bold">
        <Link href="/manpower/profile/edit" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Edit Profile & Payout UPI</Link>
        <Link href="/manpower/verification" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Identity Verification</Link>
        <Link href="/manpower/availability" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Availability Calendar</Link>
        <Link href="/manpower/earnings" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Earnings & Payouts</Link>
        <Link href="/manpower/work-history" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Work History</Link>
        <Link href="/manpower/support" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Support & Complaints</Link>
        <Link href="/manpower/settings" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Settings</Link>
      </div>
    </div>
  );
}
