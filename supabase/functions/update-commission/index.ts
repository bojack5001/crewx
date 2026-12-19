import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient, getAuthenticatedUser, getUserRoles } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabase = createServiceClient();
    const roles = await getUserRoles(supabase, user.id);

    // Strictly restrict commission mutation to Admin & Finance Admin
    const isAuthorized = roles.some((r) => ['super_admin', 'admin', 'finance_admin'].includes(r));
    if (!isAuthorized) {
      return jsonResponse(
        { error: 'Forbidden: only Super Admin, Admin, or Finance Admin may modify commission rules.' },
        403
      );
    }

    const body = await req.json();
    const commissionPercent = Number(body.commission_percent);

    if (!Number.isFinite(commissionPercent) || commissionPercent < 10 || commissionPercent > 40) {
      return jsonResponse(
        { error: 'Commission percentage must be strictly between 10% and 40%.' },
        400
      );
    }

    if (!body.reason || String(body.reason).trim().length < 5) {
      return jsonResponse({ error: 'Audit reason (min 5 characters) is required.' }, 400);
    }

    if (body.rule_id) {
      const { data: existing } = await supabase
        .from('commission_rules')
        .select('*')
        .eq('id', body.rule_id)
        .single();
      if (!existing) return jsonResponse({ error: 'Commission rule not found' }, 404);

      const { data: updated, error } = await supabase
        .from('commission_rules')
        .update({
          commission_percent: commissionPercent,
          reason: body.reason,
          effective_from: body.effective_from ?? existing.effective_from,
          effective_until: body.effective_until ?? existing.effective_until,
          approval_status: body.approval_status ?? 'approved',
          approved_by: user.id,
        })
        .eq('id', body.rule_id)
        .select()
        .single();

      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({
        rule: updated,
        note: 'Existing confirmed quotations and booking snapshots remain untouched.',
      });
    }

    const { data: created, error } = await supabase
      .from('commission_rules')
      .insert({
        name: body.name ?? `Commission Rule (${body.category})`,
        category: body.category ?? 'default',
        event_id: body.event_id ?? null,
        client_id: body.client_id ?? null,
        commission_percent: commissionPercent,
        effective_from: body.effective_from ?? new Date().toISOString().slice(0, 10),
        effective_until: body.effective_until ?? null,
        reason: body.reason,
        approval_status: body.approval_status ?? 'approved',
        created_by: user.id,
        approved_by: user.id,
      })
      .select()
      .single();

    if (error) return jsonResponse({ error: error.message }, 500);
    return jsonResponse({ rule: created }, 201);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
