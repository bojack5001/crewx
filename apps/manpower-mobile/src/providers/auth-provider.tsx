import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { FreelancerProfile, Profile } from '@crewx/shared-types';
import { supabase } from '@/lib/supabase';
import { DEMO_CREW_PROFILE } from '@/lib/demo-data';

interface ManpowerAuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  freelancerProfile: FreelancerProfile | null;
  isDemoMode: boolean;
  loading: boolean;
  enterDemoMode: () => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthCtx = createContext<ManpowerAuthState | null>(null);

export function ManpowerAuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [freelancerProfile, setFreelancerProfile] = useState<FreelancerProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    try {
      const [{ data: p }, { data: fp }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('freelancer_profiles').select('*').eq('user_id', userId).maybeSingle(),
      ]);
      setProfile((p as Profile) ?? null);
      setFreelancerProfile((fp as FreelancerProfile) ?? null);
    } catch {
      setProfile(null);
      setFreelancerProfile(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
      if (data.session?.user) {
        setIsDemoMode(false);
        await loadProfile(data.session.user.id);
      } else {
        setProfile(null);
        setFreelancerProfile(null);
      }
    } catch {
      setSession(null);
      setProfile(null);
      setFreelancerProfile(null);
    } finally {
      setLoading(false);
    }
  }, [loadProfile]);

  useEffect(() => {
    refresh();
    try {
      const { data: sub } = supabase.auth.onAuthStateChange((_evt, nextSession) => {
        setSession(nextSession);
        if (nextSession?.user) {
          setIsDemoMode(false);
          loadProfile(nextSession.user.id);
        } else if (!isDemoMode) {
          setProfile(null);
          setFreelancerProfile(null);
        }
      });
      return () => sub.subscription.unsubscribe();
    } catch {
      return undefined;
    }
  }, [refresh, loadProfile, isDemoMode]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setProfile({
      id: DEMO_CREW_PROFILE.user_id,
      email: 'crew1@crewx.in',
      phone: '+919940200001',
      full_name: DEMO_CREW_PROFILE.full_name,
      avatar_url: null,
      city: DEMO_CREW_PROFILE.current_location,
      is_active: true,
      is_suspended: false,
      terms_accepted_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    setFreelancerProfile(DEMO_CREW_PROFILE as unknown as FreelancerProfile);
  }, []);

  const signOut = useCallback(async () => {
    setIsDemoMode(false);
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore offline signOut errors
    }
    setSession(null);
    setProfile(null);
    setFreelancerProfile(null);
  }, []);

  return (
    <AuthCtx.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        freelancerProfile,
        isDemoMode,
        loading,
        enterDemoMode,
        refresh,
        signOut,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useManpowerAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useManpowerAuth must be used inside ManpowerAuthProvider');
  return ctx;
}
