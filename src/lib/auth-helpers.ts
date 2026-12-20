import type { UserRole } from '@crewx/shared-types';

export const RESEND_COOLDOWN_SECONDS = 60;

export type MappedAuthError = {
  code:
    | 'EMAIL_NOT_CONFIRMED'
    | 'RATE_LIMITED'
    | 'INVALID_CREDENTIALS'
    | 'USER_EXISTS'
    | 'WEAK_PASSWORD'
    | 'INVALID_EMAIL'
    | 'PROVIDER_DISABLED'
    | 'CONFIG_MISSING'
    | 'UNKNOWN';
  message: string;
  hint?: string;
  showResend?: boolean;
};

export function mapAuthError(err: unknown): MappedAuthError {
  const rawMessage =
    typeof err === 'string'
      ? err
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Authentication failed. Please try again.';

  const status =
    err && typeof err === 'object' && 'status' in err
      ? Number((err as { status: unknown }).status)
      : undefined;

  const lower = rawMessage.toLowerCase();

  if (lower.includes('email not confirmed')) {
    return {
      code: 'EMAIL_NOT_CONFIRMED',
      message: 'Your email address has not been confirmed yet.',
      hint: 'Check your inbox and spam/junk folder for the CREWX confirmation link, or resend it below.',
      showResend: true,
    };
  }

  if (
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('too many requests') ||
    lower.includes('for security purposes, you can only request this after')
  ) {
    return {
      code: 'RATE_LIMITED',
      message: 'Email rate limit reached. Please wait a moment before trying again.',
      hint: 'Supabase limits how many auth emails can be sent per hour on the default mailer. Avoid repeated submissions and wait for the cooldown timer.',
      showResend: true,
    };
  }

  if (lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
    return {
      code: 'INVALID_CREDENTIALS',
      message: 'Incorrect email address or password.',
      hint: 'Double-check your credentials or use "Forgot password?" to reset your password.',
    };
  }

  if (
    lower.includes('already registered') ||
    lower.includes('user already exists') ||
    lower.includes('email address is already')
  ) {
    return {
      code: 'USER_EXISTS',
      message: 'An account with this email address already exists.',
      hint: 'Switch to Sign In, or use "Forgot password?" if you do not remember your password.',
    };
  }

  if (lower.includes('password should be at least') || lower.includes('weak password')) {
    return {
      code: 'WEAK_PASSWORD',
      message: 'Please choose a stronger password (at least 8 characters with letters and numbers).',
    };
  }

  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return {
      code: 'INVALID_EMAIL',
      message: 'Please enter a valid email address.',
    };
  }

  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return {
      code: 'PROVIDER_DISABLED',
      message: 'This sign-in provider is not yet enabled on Supabase.',
      hint: 'Please continue using your email address and password.',
    };
  }

  if (lower.includes('environment variables')) {
    return {
      code: 'CONFIG_MISSING',
      message: 'Supabase authentication is not configured for this environment.',
      hint: 'Verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or PUBLISHABLE_KEY).',
    };
  }

  return {
    code: 'UNKNOWN',
    message: rawMessage,
  };
}

export function getRoleDashboardPath(role?: string | null): string {
  switch (role) {
    case 'super_admin':
    case 'admin':
    case 'finance_admin':
      return '/admin/dashboard';
    case 'operations_manager':
    case 'operations_executive':
    case 'support_executive':
      return '/operations/dashboard';
    case 'freelancer':
      return '/manpower/dashboard';
    case 'client':
    default:
      return '/client/dashboard';
  }
}

export function getPortalAuthPath(portal: 'client' | 'manpower' | UserRole): string {
  if (portal === 'manpower' || portal === 'freelancer') return '/manpower/auth';
  return '/client/auth';
}

export interface PasswordStrength {
  score: number; // 0..4
  label: string;
  color: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: '', color: 'bg-gray-200' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-blue-500' };
  return { score: 4, label: 'Strong', color: 'bg-green-600' };
}

export function getAuthCallbackUrl(portal: 'client' | 'manpower', next?: string): string {
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL || 'https://crewx-app.vercel.app';
  const params = new URLSearchParams({ portal });
  if (next) params.set('next', next);
  return `${origin}/auth/callback?${params.toString()}`;
}
