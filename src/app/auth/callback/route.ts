import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { getRoleDashboardPath } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const portal = searchParams.get('portal') === 'manpower' ? 'manpower' : 'client';
  const next = searchParams.get('next');
  const errorDesc = searchParams.get('error_description') || searchParams.get('error');

  const authPath = portal === 'manpower' ? '/manpower/auth' : '/client/auth';

  if (errorDesc) {
    return NextResponse.redirect(
      `${origin}${authPath}?error=${encodeURIComponent(errorDesc)}`
    );
  }

  try {
    const supabase = await createServerSupabaseClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(
          `${origin}${authPath}?error=${encodeURIComponent(error.message)}`
        );
      }
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (error) {
        return NextResponse.redirect(
          `${origin}${authPath}?error=${encodeURIComponent(error.message)}`
        );
      }
    } else {
      return NextResponse.redirect(
        `${origin}${authPath}?error=${encodeURIComponent('Missing verification code. Please request a new link.')}`
      );
    }

    // If user clicked a password recovery email link, send them to the inline reset view
    if (type === 'recovery' || next === 'reset') {
      return NextResponse.redirect(`${origin}${authPath}?view=reset&confirmed=1`);
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(`${origin}${authPath}?confirmed=1`);
    }

    // Authoritative server-side role lookup (never trust query params for elevated roles)
    const { data: roleRows } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .limit(1);

    const role = roleRows?.[0]?.role ?? (portal === 'manpower' ? 'freelancer' : 'client');
    const safeNext =
      next && next.startsWith('/') && !next.startsWith('//')
        ? next
        : getRoleDashboardPath(role);

    return NextResponse.redirect(`${origin}${safeNext}?confirmed=1`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to complete verification.';
    return NextResponse.redirect(`${origin}${authPath}?error=${encodeURIComponent(message)}`);
  }
}
