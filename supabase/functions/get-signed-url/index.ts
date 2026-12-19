import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient, getAuthenticatedUser, getUserRoles } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const { bucket, path } = await req.json();
    const allowedPrivateBuckets = ['company-documents', 'freelancer-documents', 'invoices'];
    if (!allowedPrivateBuckets.includes(bucket) || !path) {
      return jsonResponse({ error: 'Invalid private bucket or path' }, 400);
    }

    const supabase = createServiceClient();
    const roles = await getUserRoles(supabase, user.id);
    const isStaff = roles.some((r) =>
      ['super_admin', 'admin', 'finance_admin', 'operations_manager', 'operations_executive'].includes(r)
    );
    const isOwnerPath = String(path).startsWith(`${user.id}/`);

    if (!isStaff && !isOwnerPath) {
      return jsonResponse({ error: 'Forbidden' }, 403);
    }

    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
    if (error) return jsonResponse({ error: error.message }, 500);
    return jsonResponse({ signed_url: data.signedUrl, expires_in_seconds: 60 });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
