import Link from 'next/link';
import { PublicShell } from '@/components/shells';

export default function AccessDeniedPage() {
  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-red-200 p-8 text-center space-y-3">
          <h1 className="text-2xl font-black text-[#DC2626]">Access Denied</h1>
          <p className="text-sm text-gray-600">Your current role does not have permission to view this portal.</p>
          <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-bold">Return Home</Link>
        </div>
      </div>
    </PublicShell>
  );
}
