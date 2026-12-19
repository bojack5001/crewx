'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PublicShell } from '@/components/shells';
import { useCrewx } from '@/lib/crewx-context';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const { setActiveRole } = useCrewx();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!isSupabaseConfigured()) {
      setMsg('Supabase not configured — use the Demo Mode buttons below.');
      return;
    }
    setBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        setMsg(error?.message || 'Invalid credentials');
        return;
      }
      const { data: roleRows } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id)
        .eq('is_active', true);
      const role = roleRows?.[0]?.role ?? 'client';
      setActiveRole(role);
      if (['super_admin', 'admin', 'finance_admin'].includes(role)) router.push('/admin/dashboard');
      else if (['operations_manager', 'operations_executive', 'support_executive'].includes(role)) router.push('/operations/dashboard');
      else if (role === 'freelancer') router.push('/manpower/dashboard');
      else router.push('/client/dashboard');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Login error');
    } finally {
      setBusy(false);
    }
  };

  const enterDemo = (role: 'client' | 'freelancer' | 'operations_manager' | 'super_admin', path: string) => {
    setActiveRole(role);
    router.push(path);
  };

  return (
    <PublicShell>
      <div className="max-w-lg mx-auto px-4 py-14 space-y-6">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
          <h1 className="text-2xl font-black text-[#111111]">Sign In to CREWX</h1>
          <p className="text-xs text-gray-500 mt-1">Sign in with Supabase Auth or jump directly into Demo Mode.</p>

          {msg && <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">{msg}</div>}

          <form onSubmit={handleSupabaseLogin} className="mt-5 space-y-4">
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm"
            />
            <button disabled={busy} type="submit" className="w-full py-3 rounded-xl bg-[#111111] text-white font-bold text-sm">
              {busy ? 'Signing in...' : 'Sign In with Supabase'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
              Instant Demo Mode Switcher (Local Seed Data)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button onClick={() => enterDemo('client', '/client/dashboard')} className="py-2.5 px-3 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">
                Client PWA Demo
              </button>
              <button onClick={() => enterDemo('freelancer', '/manpower/dashboard')} className="py-2.5 px-3 rounded-xl bg-[#111111] text-white text-xs font-bold">
                Manpower PWA Demo
              </button>
              <button onClick={() => enterDemo('operations_manager', '/operations/dashboard')} className="py-2.5 px-3 rounded-xl border border-gray-300 text-xs font-bold hover:bg-gray-50">
                Operations Portal Demo
              </button>
              <button onClick={() => enterDemo('super_admin', '/admin/dashboard')} className="py-2.5 px-3 rounded-xl border border-gray-300 text-xs font-bold hover:bg-gray-50">
                Admin Control Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
