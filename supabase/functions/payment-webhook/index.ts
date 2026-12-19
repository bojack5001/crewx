import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient } from '../_shared/supabase.ts';

async function verifyHmac(payload: string, signature: string, secret: string): Promise<boolean> {
  if (!payload || !signature || !secret) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  const hex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return hex === signature;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const rawBody = await req.text();
    const webhookSecret = Deno.env.get('PAYMENT_WEBHOOK_SECRET') ?? '';
    const signature = req.headers.get('x-crewx-signature') ?? '';

    if (!webhookSecret || !(await verifyHmac(rawBody, signature, webhookSecret))) {
      return jsonResponse({ error: 'Invalid webhook signature' }, 401);
    }

    const payload = JSON.parse(rawBody);
    const idempotencyKey = req.headers.get('x-idempotency-key') ?? payload.idempotency_key;
    if (!idempotencyKey) return jsonResponse({ error: 'Missing idempotency_key' }, 400);

    const supabase = createServiceClient();

    // Idempotency guard: prevent duplicate ledger or transaction writes
    const { data: existingTx } = await supabase
      .from('payment_transactions')
      .select('id, status')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existingTx) {
      return jsonResponse({ message: 'Duplicate webhook ignored (idempotent)', transaction: existingTx });
    }

    if (payload.event_type === 'payment.captured') {
      const { payment_id, booking_id, amount, transaction_reference, provider_name, provider_payment_id } = payload;

      const { data: payment } = await supabase
        .from('payments')
        .select('*')
        .eq('id', payment_id)
        .single();
      if (!payment) return jsonResponse({ error: 'Payment record not found' }, 404);

      const { data: tx } = await supabase
        .from('payment_transactions')
        .insert({
          payment_id,
          provider_name: provider_name ?? 'sandbox_test',
          provider_payment_id,
          transaction_reference,
          idempotency_key: idempotencyKey,
          amount,
          status: 'captured',
          raw_provider_payload: payload,
        })
        .select()
        .single();

      const newPaid = Number(payment.amount_paid) + Number(amount);
      const newStatus = newPaid >= Number(payment.amount_due) ? 'paid' : 'partial_paid';
      await supabase
        .from('payments')
        .update({ amount_paid: newPaid, status: newStatus })
        .eq('id', payment_id);

      // Write separated financial ledger entries based on locked commission snapshot
      const { data: snapshot } = await supabase
        .from('commission_snapshots')
        .select('*')
        .eq('booking_id', booking_id)
        .maybeSingle();

      if (snapshot) {
        const ratio = Math.min(1, Number(amount) / Number(snapshot.client_grand_total));
        const workerPortion = Math.round(Number(snapshot.worker_payout_total) * ratio * 100) / 100;
        const revPortion = Math.round(Number(snapshot.crewx_commission_amount) * ratio * 100) / 100;
        const taxPortion = Math.round(Number(snapshot.tax_amount) * ratio * 100) / 100;
        const diff = Math.round((Number(amount) - (workerPortion + revPortion + taxPortion)) * 100) / 100;

        await supabase.from('financial_ledger').insert([
          {
            reference_id: `${transaction_reference}-COLL`,
            entry_type: 'client_funds_received',
            direction: 'debit',
            amount: Number(amount),
            event_id: snapshot.event_id,
            booking_id,
            payment_id,
            description: 'Client payment captured',
          },
          {
            reference_id: `${transaction_reference}-WPL`,
            entry_type: 'worker_payout_liability',
            direction: 'credit',
            amount: workerPortion + diff,
            event_id: snapshot.event_id,
            booking_id,
            payment_id,
            description: 'Worker payout liability allocation',
          },
          {
            reference_id: `${transaction_reference}-REV`,
            entry_type: 'crewx_platform_revenue',
            direction: 'credit',
            amount: revPortion,
            event_id: snapshot.event_id,
            booking_id,
            payment_id,
            description: 'CREWX platform commission revenue',
          },
          {
            reference_id: `${transaction_reference}-TAX`,
            entry_type: 'tax_liability',
            direction: 'credit',
            amount: taxPortion,
            event_id: snapshot.event_id,
            booking_id,
            payment_id,
            description: 'GST tax liability',
          },
        ]);
      }

      return jsonResponse({ status: 'processed', transaction: tx });
    }

    if (payload.event_type === 'payout.settled') {
      const { worker_payout_id, transaction_reference, provider_payout_id } = payload;
      await supabase
        .from('worker_payouts')
        .update({
          status: 'paid',
          provider_payout_id,
          transaction_reference,
          paid_at: new Date().toISOString(),
        })
        .eq('id', worker_payout_id);
      return jsonResponse({ status: 'payout_marked_paid' });
    }

    return jsonResponse({ status: 'ignored_event_type' });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
