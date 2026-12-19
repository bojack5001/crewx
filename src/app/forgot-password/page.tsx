'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PublicShell } from '@/components/shells';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setMsg('Supabase Auth is not configured yet.');
      return;
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setMsg(error ? error.message : 'Password reset email sent. Check your inbox.');
  };

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 space-y-4">
          <h1 className="text-2xl font-black text-[#111111]">Reset Password</h1>
          <p className="text-xs text-gray-500">Enter your registered CREWX email address.</p>
          {msg && <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs font-medium">{msg}</div>}
          <form onSubmit={onSubmit} className="space-y-4">
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.in" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <button type="submit" className="w-full py-3 rounded-xl bg-[#FF6B2C] text-white font-bold text-sm">Send Reset Link</button>
          </form>
          <Link href="/login" className="block text-center text-xs font-bold text-gray-600 hover:text-[#111111]">Back to Sign In</Link>
        </div>
      </div>
    </PublicShell>
  );
}
