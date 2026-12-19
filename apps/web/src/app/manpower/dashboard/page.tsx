'use client';

import Link from 'next/link';
import { Briefcase, CheckCircle2, Clock, IndianRupee, ShieldCheck, Calendar } from 'lucide-react';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { KpiCard, StatusBadge } from '@/components/ui';

export default function ManpowerDashboardPage() {
  const { db, activeFreelancerId } = useCrewx();
  const fl = db.freelancers.find((f) => f.id === activeFreelancerId) ?? db.freelancers[0];
  const openJobs = db.requirements.filter((r) => r.status === 'open');
  const myApps = db.applications.filter((a) => a.freelancerId === fl.id);
  const myBookings = db.bookings.filter((b) => b.freelancerId === fl.id);
  const myPayouts = db.payouts.filter((p) => p.freelancerId === fl.id);
  const totalEarned = myPayouts.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
  const pendingPayout = myPayouts.filter((p) => ['pending_verification', 'approved', 'processing'].includes(p.status)).reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2"><h1 className="text-2xl font-black text-[#111111]">Hi, {fl.fullName}</h1><StatusBadge status={fl.verificationStatus} /></div>
          <p className="text-xs text-gray-500 mt-1">Profile Completion: <strong>{fl.profileCompletion}%</strong> · {fl.city} · Free Job Access</p>
        </div>
        <Link href="/manpower/jobs" className="px-4 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Browse Open Jobs</Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard title="Available Jobs" value={openJobs.length} icon={<Briefcase className="w-4 h-4" />} />
        <KpiCard title="Applied Jobs" value={myApps.length} icon={<Clock className="w-4 h-4" />} />
        <KpiCard title="Shortlisted" value={myApps.filter((a) => a.status === 'shortlisted').length} icon={<ShieldCheck className="w-4 h-4" />} />
        <KpiCard title="Upcoming Shifts" value={myBookings.filter((b) => ['offered', 'confirmed', 'checked_in'].includes(b.status)).length} icon={<Calendar className="w-4 h-4" />} />
        <KpiCard title="Completed" value={myBookings.filter((b) => b.status === 'completed').length} icon={<CheckCircle2 className="w-4 h-4" />} />
        <KpiCard title="Total Earned" value={formatInr(totalEarned)} icon={<IndianRupee className="w-4 h-4" />} />
        <KpiCard title="Pending Payout" value={formatInr(pendingPayout)} icon={<IndianRupee className="w-4 h-4" />} />
        <KpiCard title="Rating" value={`★ ${fl.ratingAvg}`} icon={<ShieldCheck className="w-4 h-4" />} />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-bold text-[#111111] mb-3">Quick Crew Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-bold">
          <Link href="/manpower/jobs" className="p-3.5 rounded-xl bg-[#FFF2EC] text-[#FF6B2C] border border-orange-200">Find Event Jobs</Link>
          <Link href="/manpower/availability" className="p-3.5 rounded-xl bg-[#F7F8FA] border border-gray-200">Availability Calendar</Link>
          <Link href="/manpower/attendance" className="p-3.5 rounded-xl bg-[#F7F8FA] border border-gray-200">OTP Check-In / Out</Link>
          <Link href="/manpower/earnings" className="p-3.5 rounded-xl bg-[#F7F8FA] border border-gray-200">Earnings & Payouts</Link>
        </div>
      </div>
    </div>
  );
}
