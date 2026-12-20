'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import type { UserRole } from '@crewx/shared-types';
import { useCrewx } from '@/lib/crewx-context';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  evaluatePasswordStrength,
  getAuthCallbackUrl,
  getRoleDashboardPath,
  mapAuthError,
  RESEND_COOLDOWN_SECONDS,
  type MappedAuthError,
} from '@/lib/auth-helpers';

export type AuthPortal = 'client' | 'manpower';
type AuthView = 'signin' | 'signup' | 'forgot' | 'reset';

const INDIAN_CITIES = [
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Mumbai',
  'Delhi NCR',
  'Pune',
  'Coimbatore',
  'Kochi',
  'Kolkata',
  'Other',
];

const REMEMBER_EMAIL_KEY_PREFIX = 'crewx_remember_email_';

export function UnifiedAuthPage({ portal }: { portal: AuthPortal }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setActiveRole } = useCrewx();

  const isManpower = portal === 'manpower';
  const expectedSignupRole: 'client' | 'freelancer' = isManpower ? 'freelancer' : 'client';
  const rememberKey = `${REMEMBER_EMAIL_KEY_PREFIX}${portal}`;

  const [view, setView] = useState<AuthView>('signin');
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const submittingRef = useRef(false);

  // Shared fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [city, setCity] = useState('Chennai');
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // UI toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Feedback state
  const [errorState, setErrorState] = useState<MappedAuthError | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [awaitingConfirmationEmail, setAwaitingConfirmationEmail] = useState<string | null>(null);

  const passwordStrength = evaluatePasswordStrength(password);

  // Load initial query params & remembered email
  useEffect(() => {
    const paramView = searchParams.get('view') || searchParams.get('mode');
    if (paramView === 'signup' || paramView === 'register') setView('signup');
    else if (paramView === 'forgot') setView('forgot');
    else if (paramView === 'reset') setView('reset');

    const paramError = searchParams.get('error');
    if (paramError) {
      setErrorState(mapAuthError(paramError));
    }

    const confirmed = searchParams.get('confirmed');
    if (confirmed === '1' && paramView !== 'reset') {
      setSuccessMsg('Email verified successfully! You can now access your CREWX dashboard.');
    }

    try {
      const saved = localStorage.getItem(rememberKey);
      if (saved) setEmail(saved);
    } catch {
      // Ignore storage access errors
    }
  }, [searchParams, rememberKey]);

  // Cooldown timer for resend confirmation / password reset
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Redirect already authenticated users to their authoritative dashboard
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const paramView = searchParams.get('view');
    if (paramView === 'reset') return;

    let cancelled = false;
    (async () => {
      try {
        const supabase = getSupabaseClient();
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user;
        if (!user || cancelled) return;

        const { data: roleRows } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .limit(1);

        const role = (roleRows?.[0]?.role ?? expectedSignupRole) as UserRole;
        if (!cancelled) {
          setActiveRole(role);
          router.replace(getRoleDashboardPath(role));
        }
      } catch {
        // Stay on auth page if session check fails
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [expectedSignupRole, router, searchParams, setActiveRole]);

  const clearFeedback = () => {
    setErrorState(null);
    setSuccessMsg(null);
  };

  const switchView = (next: AuthView) => {
    clearFeedback();
    setView(next);
  };

  const startCooldown = useCallback((seconds = RESEND_COOLDOWN_SECONDS) => {
    setCooldown(seconds);
  }, []);

  // Ensure role-based profile row exists after active session sign-in
  const ensureProfileRows = async (
    userId: string,
    userEmail: string,
    meta: { fullName?: string; phone?: string; city?: string; role: 'client' | 'freelancer' }
  ) => {
    try {
      const supabase = getSupabaseClient();
      await supabase.from('profiles').upsert(
        {
          id: userId,
          email: userEmail,
          full_name: meta.fullName || '',
          city: meta.city || 'Chennai',
          terms_accepted_at: new Date().toISOString(),
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
      if (meta.role === 'client') {
        await supabase.from('client_profiles').upsert(
          {
            user_id: userId,
            company_name: meta.fullName || 'My Event Company',
            city: meta.city || 'Chennai',
            contact_person: meta.fullName || 'Event Client',
            contact_phone: meta.phone || '',
            contact_email: userEmail,
          },
          { onConflict: 'user_id', ignoreDuplicates: true }
        );
      } else {
        await supabase.from('freelancer_profiles').upsert(
          {
            user_id: userId,
            current_location: meta.city || 'Chennai',
            preferred_locations: [meta.city || 'Chennai'],
          },
          { onConflict: 'user_id', ignoreDuplicates: true }
        );
      }
    } catch {
      // Trigger handles provisioning server-side; ignore client RLS warnings here
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || busy) return;
    clearFeedback();

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setErrorState(mapAuthError('Please enter both your email address and password.'));
      return;
    }

    if (!isSupabaseConfigured()) {
      setErrorState(mapAuthError('Supabase environment variables are not configured.'));
      return;
    }

    submittingRef.current = true;
    setBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.user) {
        const mapped = mapAuthError(error || 'Invalid login credentials');
        setErrorState(mapped);
        if (mapped.code === 'EMAIL_NOT_CONFIRMED') {
          setAwaitingConfirmationEmail(trimmedEmail);
        }
        return;
      }

      // Persist or clear remembered email
      try {
        if (rememberMe) localStorage.setItem(rememberKey, trimmedEmail);
        else localStorage.removeItem(rememberKey);
      } catch {
        // Ignore storage errors
      }

      const { data: roleRows } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id)
        .eq('is_active', true)
        .limit(1);

      const role = (roleRows?.[0]?.role ??
        (data.user.user_metadata?.app_role === 'freelancer' ? 'freelancer' : 'client')) as UserRole;

      setActiveRole(role);
      setSuccessMsg('Signed in! Redirecting to your dashboard...');
      router.replace(getRoleDashboardPath(role));
    } catch (err) {
      setErrorState(mapAuthError(err));
    } finally {
      setBusy(false);
      submittingRef.current = false;
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || busy) return;
    clearFeedback();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedMobile = mobile.trim();

    if (trimmedName.length < 2) {
      setErrorState({ code: 'UNKNOWN', message: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorState({ code: 'INVALID_EMAIL', message: 'Please enter a valid email address.' });
      return;
    }
    if (trimmedMobile && trimmedMobile.replace(/\D/g, '').length < 10) {
      setErrorState({
        code: 'UNKNOWN',
        message: 'Please enter a valid 10-digit mobile number.',
      });
      return;
    }
    if (password.length < 8) {
      setErrorState({
        code: 'WEAK_PASSWORD',
        message: 'Password must be at least 8 characters long.',
      });
      return;
    }
    if (password !== confirmPassword) {
      setErrorState({
        code: 'UNKNOWN',
        message: 'Passwords do not match. Please re-enter your confirm password.',
      });
      return;
    }
    if (!acceptTerms) {
      setErrorState({
        code: 'UNKNOWN',
        message: 'Please accept the Terms & Conditions and Privacy Policy to continue.',
      });
      return;
    }
    if (!isSupabaseConfigured()) {
      setErrorState(mapAuthError('Supabase environment variables are not configured.'));
      return;
    }

    submittingRef.current = true;
    setBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: getAuthCallbackUrl(portal),
          data: {
            full_name: trimmedName,
            phone: trimmedMobile,
            city,
            app_role: expectedSignupRole,
          },
        },
      });

      if (error) {
        const mapped = mapAuthError(error);
        setErrorState(mapped);
        if (mapped.code === 'RATE_LIMITED') startCooldown(60);
        return;
      }

      // If email already exists, Supabase may return an empty identities array
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorState({
          code: 'USER_EXISTS',
          message: 'An account with this email address already exists.',
          hint: 'Switch to Sign In or use Forgot Password to recover access.',
        });
        return;
      }

      // Case 1: Email confirmation is disabled — session returned immediately
      if (data.session && data.user) {
        await ensureProfileRows(data.user.id, trimmedEmail, {
          fullName: trimmedName,
          phone: trimmedMobile,
          city,
          role: expectedSignupRole,
        });
        setActiveRole(expectedSignupRole);
        setSuccessMsg('Account created! Redirecting to your dashboard...');
        router.replace(getRoleDashboardPath(expectedSignupRole));
        return;
      }

      // Case 2: Email confirmation is enabled — instruct user clearly
      setAwaitingConfirmationEmail(trimmedEmail);
      setSuccessMsg(
        `Account created! We sent a confirmation link to ${trimmedEmail}. Please check your inbox and spam/junk folder, then click the link to activate your account.`
      );
      startCooldown(RESEND_COOLDOWN_SECONDS);
      setView('signin');
    } catch (err) {
      setErrorState(mapAuthError(err));
    } finally {
      setBusy(false);
      submittingRef.current = false;
    }
  };

  const handleResendConfirmation = async () => {
    const targetEmail = (awaitingConfirmationEmail || email).trim().toLowerCase();
    if (!targetEmail || cooldown > 0 || resendBusy) return;
    clearFeedback();

    if (!isSupabaseConfigured()) {
      setErrorState(mapAuthError('Supabase environment variables are not configured.'));
      return;
    }

    setResendBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: {
          emailRedirectTo: getAuthCallbackUrl(portal),
        },
      });
      if (error) {
        const mapped = mapAuthError(error);
        setErrorState(mapped);
        startCooldown(RESEND_COOLDOWN_SECONDS);
      } else {
        setAwaitingConfirmationEmail(targetEmail);
        setSuccessMsg(
          `Confirmation email re-sent to ${targetEmail}. Please check your inbox and spam/junk folder.`
        );
        startCooldown(RESEND_COOLDOWN_SECONDS);
      }
    } catch (err) {
      setErrorState(mapAuthError(err));
    } finally {
      setResendBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || busy || cooldown > 0) return;
    clearFeedback();

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorState({ code: 'INVALID_EMAIL', message: 'Please enter your registered email address.' });
      return;
    }
    if (!isSupabaseConfigured()) {
      setErrorState(mapAuthError('Supabase environment variables are not configured.'));
      return;
    }

    submittingRef.current = true;
    setBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: getAuthCallbackUrl(portal, 'reset'),
      });
      if (error) {
        const mapped = mapAuthError(error);
        setErrorState(mapped);
        if (mapped.code === 'RATE_LIMITED') startCooldown(RESEND_COOLDOWN_SECONDS);
        return;
      }
      setSuccessMsg(
        `Password reset link sent to ${trimmedEmail}. Please check your inbox and spam/junk folder.`
      );
      startCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setErrorState(mapAuthError(err));
    } finally {
      setBusy(false);
      submittingRef.current = false;
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || busy) return;
    clearFeedback();

    if (password.length < 8) {
      setErrorState({ code: 'WEAK_PASSWORD', message: 'New password must be at least 8 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setErrorState({ code: 'UNKNOWN', message: 'Passwords do not match.' });
      return;
    }

    submittingRef.current = true;
    setBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorState(mapAuthError(error));
        return;
      }
      setSuccessMsg('Password updated successfully! Redirecting to your dashboard...');
      setTimeout(() => {
        router.replace(getRoleDashboardPath(expectedSignupRole));
      }, 900);
    } catch (err) {
      setErrorState(mapAuthError(err));
    } finally {
      setBusy(false);
      submittingRef.current = false;
    }
  };

  const handleGoogleSignIn = async () => {
    if (oauthBusy || busy) return;
    clearFeedback();
    if (!isSupabaseConfigured()) {
      setErrorState(mapAuthError('Supabase environment variables are not configured.'));
      return;
    }

    setOauthBusy(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthCallbackUrl(portal),
        },
      });
      if (error) {
        setErrorState(mapAuthError(error));
      }
    } catch (err) {
      setErrorState(mapAuthError(err));
    } finally {
      setOauthBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      {/* Top quick switch between portals */}
      <div className="w-full max-w-[440px] flex items-center justify-between mb-4 text-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-1 font-semibold text-gray-500 hover:text-[#111111] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>
        <Link
          href={isManpower ? '/client/auth' : '/manpower/auth'}
          className="font-semibold text-[#FF6B2C] hover:underline"
        >
          {isManpower ? 'Hiring Crew? Client Portal →' : 'Looking for Gigs? Crew Portal →'}
        </Link>
      </div>

      {/* Main unified authentication card */}
      <div className="w-full max-w-[440px] bg-white rounded-3xl border border-gray-200/90 shadow-[0_12px_40px_-16px_rgba(17,17,17,0.12)] p-6 sm:p-8">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm mb-3 ${
              isManpower ? 'bg-[#111111]' : 'bg-[#FF6B2C]'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isManpower ? 'bg-[#FF6B2C]' : 'bg-[#111111]'
              }`}
            >
              <span className="text-white font-black text-xl tracking-tighter">C</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-[#FF6B2C] border border-orange-200 uppercase tracking-wider">
              {isManpower ? 'Manpower · Crew' : 'Client · Organiser'}
            </span>
          </div>

          <h1 className="text-2xl font-black text-[#111111] tracking-tight mt-1">
            Welcome to CREWX
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {view === 'forgot'
              ? 'Reset your password securely via email'
              : view === 'reset'
                ? 'Choose a new strong password for your account'
                : isManpower
                  ? 'Find Direct Event Gigs'
                  : 'Find and Hire the Right Event Crew'}
          </p>
        </div>

        {/* Segmented Sign In / Sign Up Switcher (hidden in forgot/reset) */}
        {(view === 'signin' || view === 'signup') && (
          <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => switchView('signin')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                view === 'signin'
                  ? 'bg-white text-[#111111] shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchView('signup')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                view === 'signup'
                  ? 'bg-white text-[#111111] shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Success / Confirmation Alert */}
        {successMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-green-50 border border-green-200 text-green-800 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">{successMsg}</div>
          </div>
        )}

        {/* Error Alert */}
        {errorState && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-bold">{errorState.message}</p>
              {errorState.hint && <p className="text-red-700/90 leading-relaxed">{errorState.hint}</p>}
            </div>
          </div>
        )}

        {/* Resend Confirmation Action (when awaiting confirmation or rate-limited/unconfirmed) */}
        {(awaitingConfirmationEmail || errorState?.showResend) && view !== 'reset' && (
          <div className="mb-4 p-3 rounded-2xl bg-orange-50/70 border border-orange-200/80 flex items-center justify-between gap-2">
            <div className="text-[11px] text-gray-700 leading-snug">
              Didn&apos;t receive the confirmation email? Check spam or resend.
            </div>
            <button
              type="button"
              disabled={resendBusy || cooldown > 0}
              onClick={handleResendConfirmation}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-orange-300 text-[#FF6B2C] text-[11px] font-bold hover:bg-orange-50 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3 h-3 ${resendBusy ? 'animate-spin' : ''}`} />
              {cooldown > 0 ? `Resend (${cooldown}s)` : resendBusy ? 'Sending...' : 'Resend'}
            </button>
          </div>
        )}

        {/* 1. SIGN IN FORM */}
        {view === 'signin' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm text-[#111111] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm text-[#111111] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-gray-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-[#FF6B2C] focus:ring-[#FF6B2C]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => switchView('forgot')}
                className="font-bold text-[#FF6B2C] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white font-bold text-sm shadow-sm shadow-orange-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-gray-200" />
              <span className="shrink-0 px-3 text-[11px] font-medium text-gray-400">or</span>
              <div className="flex-grow border-t border-gray-200" />
            </div>

            <button
              type="button"
              disabled={oauthBusy || busy}
              onClick={handleGoogleSignIn}
              className="w-full py-3 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-[#111111] font-semibold text-sm flex items-center justify-center gap-2.5 transition-all disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              {oauthBusy ? 'Connecting to Google...' : 'Continue with Google'}
            </button>

            <p className="text-[11px] text-center text-gray-500 leading-relaxed pt-1">
              By continuing, you agree to our{' '}
              <Link href="/terms-and-conditions" className="font-semibold text-[#111111] hover:underline">
                Terms
              </Link>{' '}
              and{' '}
              <Link href="/privacy-policy" className="font-semibold text-[#111111] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>

            <div className="pt-3 border-t border-gray-100 text-center text-xs text-gray-600">
              New to CREWX?{' '}
              <button
                type="button"
                onClick={() => switchView('signup')}
                className="font-bold text-[#FF6B2C] hover:underline"
              >
                Create an account
              </button>
            </div>
          </form>
        )}

        {/* 2. SIGN UP FORM */}
        {view === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="name"
                  placeholder={isManpower ? 'Your full name' : 'Your name / organiser name'}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mobile Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="+91 98XXXXXXXX"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">City</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                  >
                    {INDIAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Min 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 flex gap-1">
                    {[1, 2, 3, 4].map((lvl) => (
                      <span
                        key={lvl}
                        className={`h-1 flex-1 rounded-full ${
                          lvl <= passwordStrength.score ? passwordStrength.color : 'bg-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-gray-600">
                    {passwordStrength.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Confirm Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-10 pr-11 py-2.5 rounded-2xl border bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 ${
                    confirmPassword && confirmPassword !== password
                      ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                      : 'border-gray-200 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== password && (
                <p className="text-[11px] text-red-600 font-semibold mt-1">
                  Passwords do not match.
                </p>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-gray-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#FF6B2C] focus:ring-[#FF6B2C]"
              />
              <span>
                I agree to the{' '}
                <Link href="/terms-and-conditions" className="font-bold text-[#111111] hover:underline">
                  Terms &amp; Conditions
                </Link>{' '}
                and{' '}
                <Link href="/privacy-policy" className="font-bold text-[#111111] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white font-bold text-sm shadow-sm shadow-orange-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>

            <div className="pt-2 border-t border-gray-100 text-center text-xs text-gray-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="font-bold text-[#FF6B2C] hover:underline"
              >
                Sign In
              </button>
            </div>
          </form>
        )}

        {/* 3. FORGOT PASSWORD INLINE FORM */}
        {view === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || cooldown > 0}
              className="w-full py-3.5 rounded-2xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending reset link...
                </>
              ) : cooldown > 0 ? (
                `Resend available in ${cooldown}s`
              ) : (
                'Send Reset Link'
              )}
            </button>

            <button
              type="button"
              onClick={() => switchView('signin')}
              className="w-full py-2.5 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
            >
              ← Back to Sign In
            </button>
          </form>
        )}

        {/* 4. RESET PASSWORD INLINE FORM (after clicking recovery link) */}
        {view === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="Min 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-2xl border border-gray-200 bg-[#F7F8FA]/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/30 focus:border-[#FF6B2C]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Updating password...
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </form>
        )}
      </div>

      {/* Trust Footer */}
      <div className="mt-5 flex items-center gap-1.5 text-[11px] text-gray-500">
        <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
        <span>EVERY EVENT. EVERY CREW. · Secured by Supabase Auth</span>
      </div>
    </div>
  );
}
