'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import type { PermissionKey, Profile, UserRole } from '@crewx/shared-types';
import { canAccessPortal, hasPermission } from '@crewx/business-logic';
import { getSupabaseClient } from '@/lib/supabase';

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  roles: UserRole[];
  primaryRole: UserRole | null;
  loading: boolean;
  error: string | null;
  can: (perm: PermissionKey) => boolean;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function OperationsAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data: sessionData, error: sessionErr } = await supabase.auth.getUser();
      if (sessionErr || !sessionData.user) {
        setUser(null);
        setProfile(null);
        setRoles([]);
        return;
      }

      setUser(sessionData.user);
      const [{ data: prof }, { data: roleRows }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', sessionData.user.id).single(),
        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', sessionData.user.id)
          .eq('is_active', true),
      ]);

      setProfile(prof as Profile | null);
      const activeRoles = ((roleRows ?? []) as Array<{ role: UserRole }>).map((r) => r.role);
      setRoles(activeRoles);

      const allowed = activeRoles.some((r) => canAccessPortal(r, 'operations_web'));
      if (!allowed && activeRoles.length > 0) {
        setError('Access denied: Your account does not have Operations Portal permissions.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to initialize authentication');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    try {
      const supabase = getSupabaseClient();
      const { data: sub } = supabase.auth.onAuthStateChange(() => {
        loadSession();
      });
      return () => sub.subscription.unsubscribe();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to initialize authentication');
      setLoading(false);
    }
  }, [loadSession]);

  const primaryRole =
    roles.find((r) => canAccessPortal(r, 'operations_web')) ?? roles[0] ?? null;

  const can = useCallback(
    (perm: PermissionKey) => roles.some((r) => hasPermission(r, perm)),
    [roles]
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setRoles([]);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, profile, roles, primaryRole, loading, error, can, signOut, refresh: loadSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useOperationsAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useOperationsAuth must be used inside OperationsAuthProvider');
  return ctx;
}
