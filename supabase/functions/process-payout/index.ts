import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient, getAuthenticatedUser, getUserRoles } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabase = createServiceClient();
    const roles = await getUserRoles(supabase, user.id);
    if (!roles.some((r) => ['super_admin', 'admin', 'finance_admin'].includes(r))) {
      return jsonResponse({ error: 'Forbidden: Finance Admin or Admin permission required' }, 403);
    }

    const { worker_payout_id, action, rejection_reason } = await req.json();
    const idempotencyKey = req.headers.get('x-idempotency-key') ?? `payout-${worker_payout_id}-${action}`;

    const { data: payout, error: pErr } = await supabase
      .from('worker_payouts')
      .select('*, freelancer_profiles!inner(user_id, payout_upi_id, payout_ifsc, payout_account_last4)')
      .eq('id', worker_payout_id)
      .single();
    if (pErr || !payout) return jsonResponse({ error: 'Payout record not found' }, 404);

    if (action === 'reject') {
      if (!rejection_reason) return jsonResponse({ error: 'Rejection reason required' }, 400);
      const { data: updated } = await supabase
        .from('worker_payouts')
        .update({ status: 'on_hold', rejection_reason, approved_by: user.id })
        .eq('id', worker_payout_id)
        .select()
        .single();
      return jsonResponse({ payout: updated });
    }

    // Verify attendance & event completion before approving/processing
    const { data: attendance } = await supabase
      .from('attendance_records')
      .select('status')
      .eq('booking_worker_id', payout.booking_worker_id)
      .single();

    if (!attendance || !['checked_out', 'verified'].includes(attendance.status)) {
      return jsonResponse(
        { error: 'Cannot process payout until worker attendance is checked out or verified.' },
        400
      );
    }

    if (payout.status === 'paid' || payout.status === 'processing') {
      return jsonResponse({ error: `Payout is already in "${payout.status}" state (idempotent guard).` }, 409);
    }

    // Dispatch via configured payment provider mode; NEVER mark 'paid' until provider confirms
    const providerMode = Deno.env.get('PAYMENT_PROVIDER_MODE') ?? 'sandbox_test';
    const providerPayoutId = `${providerMode === 'sandbox_test' ? 'sbx' : 'live'}_pout_${worker_payout_id.slice(0, 8)}`;

    const { data: updated, error: updErr } = await supabase
      .from('worker_payouts')
      .update({
        status: 'processing',
        provider_name: providerMode,
        provider_payout_id: providerPayoutId,
        idempotency_key: idempotencyKey,
        approved_by: user.id,
      })
      .eq('id', worker_payout_id)
      .select()
      .single();

    if (updErr) return jsonResponse({ error: updErr.message }, 500);

    await supabase.from('notifications').insert({
      user_id: payout.freelancer_profiles.user_id,
      title: 'Payout Initiated',
      body: `Your payout of ₹${Number(payout.net_payout_amount).toLocaleString('en-IN')} is now processing.`,
      type: 'payout_initiated',
      reference_type: 'worker_payout',
      reference_id: payout.id,
    });

    return jsonResponse({
      payout: updated,
      note: 'Payout moved to processing. Final paid state requires payment-webhook confirmation.',
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
