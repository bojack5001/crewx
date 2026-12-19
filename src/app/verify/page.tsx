import Link from 'next/link';
import { PublicShell } from '@/components/shells';

export default function VerifyPage() {
  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 text-center space-y-3">
          <h1 className="text-2xl font-black text-[#111111]">Account Verification</h1>
          <p className="text-sm text-gray-600">Check your email inbox to confirm your CREWX account, then sign in.</p>
          <Link href="/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Go to Sign In</Link>
        </div>
      </div>
    </PublicShell>
  );
}
