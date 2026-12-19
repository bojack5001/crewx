import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient, getAuthenticatedUser, getUserRoles } from '../_shared/supabase.ts';

function roundInr(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabase = createServiceClient();
    const { event_id } = await req.json();
    if (!event_id) return jsonResponse({ error: 'event_id is required' }, 400);

    // Verify caller owns the event or is admin/finance/ops
    const roles = await getUserRoles(supabase, user.id);
    const { data: event, error: evtErr } = await supabase
      .from('events')
      .select('*, client_profiles!inner(id, user_id, subscription_tier)')
      .eq('id', event_id)
      .single();

    if (evtErr || !event) return jsonResponse({ error: 'Event not found' }, 404);

    const isOwner = event.client_profiles.user_id === user.id;
    const isStaff = roles.some((r) =>
      ['super_admin', 'admin', 'finance_admin', 'operations_manager'].includes(r)
    );
    if (!isOwner && !isStaff) return jsonResponse({ error: 'Forbidden' }, 403);

    const { data: requirements, error: reqErr } = await supabase
      .from('event_requirements')
      .select('*')
      .eq('event_id', event_id)
      .neq('status', 'cancelled');

    if (reqErr || !requirements?.length) {
      return jsonResponse({ error: 'No active manpower requirements found for this event' }, 400);
    }

    // Server-side commission resolution ONLY (ignores any client-submitted percentage)
    const totalWorkers = requirements.reduce((acc, r) => acc + r.quantity_required, 0);
    const workerPayoutTotal = roundInr(
      requirements.reduce((acc, r) => acc + r.quantity_required * Number(r.worker_payout_per_person), 0)
    );

    const today = new Date().toISOString().slice(0, 10);
    const { data: rules } = await supabase
      .from('commission_rules')
      .select('*')
      .eq('is_active', true)
      .eq('approval_status', 'approved')
      .lte('effective_from', today);

    const { data: settings } = await supabase
      .from('commission_settings')
      .select('*')
      .eq('is_active', true)
      .eq('approval_status', 'approved')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const activeRules = (rules ?? []).filter((r) => !r.effective_until || r.effective_until >= today);
    const matchedRule =
      activeRules.find((r) => r.category === 'event_override' && r.event_id === event_id) ||
      activeRules.find((r) => r.category === 'enterprise_client' && r.client_id === event.client_id) ||
      (event.is_urgent ? activeRules.find((r) => r.category === 'urgent_recruitment') : null) ||
      (event.recruitment_mode === 'crewx_assisted' && totalWorkers >= 15
        ? activeRules.find((r) => r.category === 'complex_assisted')
        : null) ||
      (totalWorkers >= 25 ? activeRules.find((r) => r.category === 'bulk_recruitment') : null) ||
      activeRules.find((r) => r.category === 'default');

    const commissionPercent = Number(
      matchedRule?.commission_percent ?? settings?.default_commission_percent ?? 20
    );

    if (commissionPercent < 10 || commissionPercent > 40) {
      return jsonResponse({ error: 'Resolved commission rate violates 10%-40% policy' }, 500);
    }

    const taxPercent = Number(settings?.default_tax_percent ?? 18);
    const advancePercent = Number(settings?.default_advance_percent ?? 50);

    const crewxCommission = roundInr(workerPayoutTotal * (commissionPercent / 100));
    const clientSubtotal = roundInr(workerPayoutTotal + crewxCommission);
    const taxAmount = roundInr(crewxCommission * (taxPercent / 100));
    const totalAmount = roundInr(clientSubtotal + taxAmount);
    const advanceAmount = roundInr(totalAmount * (advancePercent / 100));
    const remainingBalance = roundInr(totalAmount - advanceAmount);

    const quotationNumber = `QT-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    const { data: quotation, error: qErr } = await supabase
      .from('quotations')
      .insert({
        event_id,
        client_id: event.client_id,
        quotation_number: quotationNumber,
        worker_payout_total: workerPayoutTotal,
        platform_fee_amount: crewxCommission,
        tax_amount: taxAmount,
        other_charges_amount: 0,
        total_amount: totalAmount,
        advance_amount: advanceAmount,
        remaining_balance: remainingBalance,
        status: 'sent',
        expires_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
        created_by: user.id,
      })
      .select()
      .single();

    if (qErr) return jsonResponse({ error: qErr.message }, 500);

    const qItems = requirements.map((r) => ({
      quotation_id: quotation.id,
      requirement_id: r.id,
      job_role: r.job_role,
      quantity: r.quantity_required,
      worker_payout_per_person: Number(r.worker_payout_per_person),
      worker_payout_line_total: roundInr(r.quantity_required * Number(r.worker_payout_per_person)),
    }));
    await supabase.from('quotation_items').insert(qItems);

    // Store immutable commission snapshot tied to quotation
    await supabase.from('commission_snapshots').insert({
      quotation_id: quotation.id,
      event_id,
      commission_rule_id: matchedRule?.id ?? null,
      commission_percent: commissionPercent,
      worker_payout_total: workerPayoutTotal,
      crewx_commission_amount: crewxCommission,
      client_subtotal: clientSubtotal,
      tax_percent: taxPercent,
      tax_amount: taxAmount,
      gateway_fee_amount: 0,
      client_grand_total: totalAmount,
      calculation_basis: `worker_payout_total (${workerPayoutTotal}) + ${commissionPercent}% crewx_commission (${crewxCommission}) + ${taxPercent}% gst (${taxAmount})`,
      is_locked: true,
      created_by: user.id,
    });

    await supabase.from('events').update({ status: 'quotation_sent' }).eq('id', event_id);

    await supabase.from('notifications').insert({
      user_id: event.client_profiles.user_id,
      title: 'Quotation Available',
      body: `Quotation ${quotationNumber} for "${event.title}" is ready. Total: ₹${totalAmount.toLocaleString('en-IN')}.`,
      type: 'quotation_received',
      reference_type: 'quotation',
      reference_id: quotation.id,
    });

    // Return transparent client quotation WITHOUT exposing internal rule table details
    return jsonResponse({
      quotation,
      items: qItems,
    });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
