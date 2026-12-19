import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient, getAuthenticatedUser, getUserRoles } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabase = createServiceClient();
    const roles = await getUserRoles(supabase, user.id);
    const { event_id, quotation_id, assignments } = await req.json();
    // assignments: Array<{ requirement_id: string, freelancer_id: string, reporting_location?: string, reporting_time?: string }>

    if (!event_id || !Array.isArray(assignments) || assignments.length === 0) {
      return jsonResponse({ error: 'event_id and non-empty assignments are required' }, 400);
    }

    const { data: event, error: evtErr } = await supabase
      .from('events')
      .select('*, client_profiles!inner(id, user_id)')
      .eq('id', event_id)
      .single();
    if (evtErr || !event) return jsonResponse({ error: 'Event not found' }, 404);

    const isOwner = event.client_profiles.user_id === user.id;
    const isOpsOrAdmin = roles.some((r) =>
      ['super_admin', 'admin', 'operations_manager', 'operations_executive'].includes(r)
    );
    if (!isOwner && !isOpsOrAdmin) return jsonResponse({ error: 'Forbidden' }, 403);

    const bookingCode = `CRX-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    const { data: booking, error: bookErr } = await supabase
      .from('bookings')
      .insert({
        event_id,
        client_id: event.client_id,
        quotation_id: quotation_id ?? null,
        booking_code: bookingCode,
        status: 'confirmed',
        recruitment_mode: event.recruitment_mode,
        confirmed_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (bookErr) return jsonResponse({ error: bookErr.message }, 500);

    // Link existing immutable commission snapshot from quotation to this booking
    if (quotation_id) {
      await supabase
        .from('commission_snapshots')
        .update({ booking_id: booking.id })
        .eq('quotation_id', quotation_id)
        .is('booking_id', null);
    }

    const { data: reqs } = await supabase
      .from('event_requirements')
      .select('id, worker_payout_per_person')
      .eq('event_id', event_id);
    const reqPayoutMap = new Map((reqs ?? []).map((r) => [r.id, Number(r.worker_payout_per_person)]));

    const workerRows = assignments.map((a) => ({
      booking_id: booking.id,
      requirement_id: a.requirement_id,
      freelancer_id: a.freelancer_id,
      agreed_worker_payout: reqPayoutMap.get(a.requirement_id) ?? 1000,
      status: 'offered',
      reporting_location: a.reporting_location ?? event.venue_name,
      reporting_time: a.reporting_time ?? event.start_time,
    }));

    const { data: insertedWorkers, error: bwErr } = await supabase
      .from('booking_workers')
      .insert(workerRows)
      .select('*, freelancer_profiles!inner(user_id)');
    if (bwErr) return jsonResponse({ error: bwErr.message }, 500);

    // Create scheduled attendance rows & notify workers
    const attendanceRows = (insertedWorkers ?? []).map((bw) => ({
      booking_worker_id: bw.id,
      booking_id: booking.id,
      event_id,
      freelancer_id: bw.freelancer_id,
      status: 'scheduled',
    }));
    await supabase.from('attendance_records').insert(attendanceRows);

    const workerNotifications = (insertedWorkers ?? []).map((bw) => ({
      user_id: bw.freelancer_profiles.user_id,
      title: 'Booking Offer Received',
      body: `You have been selected for "${event.title}" on ${event.event_date}. Confirm your participation.`,
      type: 'booking_offer',
      reference_type: 'booking_worker',
      reference_id: bw.id,
    }));
    await supabase.from('notifications').insert(workerNotifications);

    return jsonResponse({ booking, workers_assigned: insertedWorkers?.length ?? 0 });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
