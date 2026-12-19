import { PublicShell } from '@/components/shells';

export default function HowItWorksPage() {
  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 py-14 space-y-6">
        <h1 className="text-3xl font-black text-[#111111]">How CREWX Works</h1>
        <div className="space-y-4">
          {[
            ['1. Client submits event requirements', 'Specify event date, venue, shift hours, dress code, food/transport, and exact worker payout per role.'],
            ['2. Transparent quotation & commission', 'Platform commission (10%–40%) is added on top of worker payouts and locked as an immutable snapshot upon approval.'],
            ['3. Recruitment & Selection', 'Verified freelancers apply for free. Choose Direct Selection or CREWX-Assisted Operations shortlisting.'],
            ['4. Attendance & Payouts', 'On-site OTP check-in/out verifies completion, and workers receive 100% of their agreed payout.'],
          ].map(([t, d]) => (
            <div key={t} className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="font-bold text-[#111111]">{t}</h2>
              <p className="text-sm text-gray-600 mt-1">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
