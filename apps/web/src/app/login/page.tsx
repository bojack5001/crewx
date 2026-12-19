'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PublicShell } from '@/components/shells';
import { useCrewx } from '@/lib/crewx-context';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const { setActiveRole } = useCrewx();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [signupRole, setSignupRole] = useState<'client' | 'freelancer'>('client');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setIsError(false);

    if (!isSupabaseConfigured()) {
      setIsError(true);
      setMsg('Supabase environment variables are missing. Configure apps/web/.env.local.');
      return;
    }

    setBusy(true);
    try {
      const supabase = getSupabaseClient();

      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, app_role: signupRole } },
        });
        if (error) {
          setIsError(true);
          setMsg(error.message);
        } else {
          setMsg('Account created successfully. Check your email or sign in now.');
          setMode('login');
        }
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        setIsError(true);
        setMsg(error?.message || 'Invalid login credentials.');
        return;
      }

      const { data: roleRows } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id)
        .eq('is_active', true);

      const role = roleRows?.[0]?.role ?? 'client';
      setActiveRole(role);

      if (['super_admin', 'admin', 'finance_admin'].includes(role)) {
        router.push('/admin/dashboard');
      } else if (['operations_manager', 'operations_executive', 'support_executive'].includes(role)) {
        router.push('/operations/dashboard');
      } else if (role === 'freelancer') {
        router.push('/manpower/dashboard');
      } else {
        router.push('/client/dashboard');
      }
    } catch (err) {
      setIsError(true);
      setMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicShell>
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
          <h1 className="text-2xl font-black text-[#111111]">
            {mode === 'login' ? 'Sign In to CREWX' : 'Create CREWX Account'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Enterprise role-based access powered by Supabase Auth.
          </p>

          <div className="grid grid-cols-2 gap-2 mt-5 p-1 bg-gray-100 rounded-xl">
            <button
              type="button"
              onClick={() => { setMode('login'); setMsg(null); }}
              className={`py-2 rounded-lg text-xs font-bold ${mode === 'login' ? 'bg-white text-[#111111] shadow-sm' : 'text-gray-600'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setMsg(null); }}
              className={`py-2 rounded-lg text-xs font-bold ${mode === 'signup' ? 'bg-white text-[#111111] shadow-sm' : 'text-gray-600'}`}
            >
              Register
            </button>
          </div>

          {msg && (
            <div className={`mt-4 p-3 rounded-xl text-xs font-medium border ${isError ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-800'}`}>
              {msg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSignupRole('client')}
                    className={`py-2 rounded-xl border text-xs font-bold ${signupRole === 'client' ? 'border-[#FF6B2C] bg-[#FFF2EC] text-[#FF6B2C]' : 'border-gray-200 text-gray-600'}`}
                  >
                    Event Client
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignupRole('freelancer')}
                    className={`py-2 rounded-xl border text-xs font-bold ${signupRole === 'freelancer' ? 'border-[#FF6B2C] bg-[#FFF2EC] text-[#FF6B2C]' : 'border-gray-200 text-gray-600'}`}
                  >
                    Event Crew
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]"
                />
              </>
            )}

            <input
              type="email"
              required
              placeholder="Work email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password (min 8 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]"
            />
            <button
              disabled={busy}
              type="submit"
              className="w-full py-3 rounded-xl bg-[#111111] hover:bg-black/90 text-white font-bold text-sm disabled:opacity-60"
            >
              {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </PublicShell>
  );
}
