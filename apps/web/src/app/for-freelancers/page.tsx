import Link from 'next/link';
import { PublicShell } from '@/components/shells';

export default function ForFreelancersPage() {
  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 py-14 space-y-6">
        <h1 className="text-3xl font-black text-[#111111]">CREWX for Promoters, Hostesses & Event Crew</h1>
        <p className="text-gray-600">Apply directly to genuine Chennai & Bengaluru event gigs. Free job access, upfront shift details, and zero hidden deductions from your agreed payout.</p>
        <div className="flex gap-3">
          <Link href="/manpower/dashboard" className="px-5 py-3 rounded-xl bg-[#FF6B2C] text-white font-bold text-sm">Open Manpower App</Link>
          <Link href="/manpower/jobs" className="px-5 py-3 rounded-xl bg-[#111111] text-white font-bold text-sm">Browse Live Jobs</Link>
        </div>
      </div>
    </PublicShell>
  );
}
