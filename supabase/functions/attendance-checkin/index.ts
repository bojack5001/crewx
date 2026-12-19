import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient, getAuthenticatedUser } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const { booking_worker_id, otp, action, latitude, longitude } = await req.json();
    const supabase = createServiceClient();

    const { data: bw, error: bwErr } = await supabase
      .from('booking_workers')
      .select('*, freelancer_profiles!inner(user_id)')
      .eq('id', booking_worker_id)
      .single();
    if (bwErr || !bw) return jsonResponse({ error: 'Assignment not found' }, 404);
    if (bw.freelancer_profiles.user_id !== user.id) return jsonResponse({ error: 'Forbidden' }, 403);

    if (action === 'check_in') {
      if (bw.checkin_otp !== String(otp).trim()) {
        return jsonResponse({ error: 'Invalid check-in OTP' }, 400);
      }
      const now = new Date().toISOString();
      await supabase.from('booking_workers').update({ status: 'checked_in' }).eq('id', booking_worker_id);
      const { data: att } = await supabase
        .from('attendance_records')
        .update({
          status: 'checked_in',
          check_in_at: now,
          check_in_method: 'otp',
          check_in_lat: latitude ?? null,
          check_in_lng: longitude ?? null,
        })
        .eq('booking_worker_id', booking_worker_id)
        .select()
        .single();
      return jsonResponse({ attendance: att });
    }

    if (action === 'check_out') {
      const now = new Date().toISOString();
      await supabase.from('booking_workers').update({ status: 'checked_out' }).eq('id', booking_worker_id);
      const { data: att } = await supabase
        .from('attendance_records')
        .update({
          status: 'checked_out',
          check_out_at: now,
        })
        .eq('booking_worker_id', booking_worker_id)
        .select()
        .single();
      return jsonResponse({ attendance: att });
    }

    return jsonResponse({ error: 'Invalid action' }, 400);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
