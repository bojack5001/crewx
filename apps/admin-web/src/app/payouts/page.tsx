'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Send, XCircle } from 'lucide-react';
import type { WorkerPayout } from '@crewx/shared-types';
import { formatInr } from '@crewx/business-logic';
import { getSupabaseClient } from '@/lib/supabase';
import { useAdminAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, EmptyState, ErrorBanner } from '@/components/ui';

interface PayoutRow extends WorkerPayout {
  events?: { title: string };
  freelancer_profiles?: { payout_upi_id: string | null; profiles?: { full_name: string } };
}

export default function AdminPayoutsPage() {
  const { can } = useAdminAuth();
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: pErr } = await supabase
        .from('worker_payouts')
        .select('*, events(title), freelancer_profiles(payout_upi_id, profiles(full_name))')
        .order('created_at', { ascending: false });
      if (pErr) throw pErr;
      setPayouts((data ?? []) as PayoutRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load payouts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  const handleDispatch = async (payoutId: string) => {
    if (!can('payouts.process')) return;
    setFeedback(null);
    const supabase = getSupabaseClient();
    const { data, error: fnErr } = await supabase.functions.invoke('process-payout', {
      body: { worker_payout_id: payoutId, action: 'approve_and_process' },
    });
    if (fnErr || data?.error) {
      setFeedback(`Blocked: ${fnErr?.message || data?.error}`);
    } else {
      setFeedback(data?.note || 'Payout moved to processing.');
    }
    loadPayouts();
  };

  const handleReject = async (payoutId: string) => {
    if (!can('payouts.approve')) return;
    const supabase = getSupabaseClient();
    await supabase.functions.invoke('process-payout', {
      body: {
        worker_payout_id: payoutId,
        action: 'reject',
        rejection_reason: 'Placed on hold pending attendance/bank verification',
      },
    });
    loadPayouts();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadPayouts} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">Worker Payout Management</h1>
        <p className="text-sm text-gray-500">
          Zero hidden deductions. Payouts require attendance verification and stay in Processing until provider webhook confirmation.
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs font-medium text-[#111111]">
          {feedback}
        </div>
      )}

      {payouts.length === 0 ? (
        <EmptyState title="No payouts queued" description="Verified worker assignments will appear here." />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500 bg-gray-50">
                <th className="py-3.5 px-4">Worker</th>
                <th className="py-3.5 px-4">Event</th>
                <th className="py-3.5 px-4">Agreed Payout</th>
                <th className="py-3.5 px-4">Txn Ref</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="py-4 px-4">
                    <p className="font-semibold">{p.freelancer_profiles?.profiles?.full_name}</p>
                    <p className="text-xs text-gray-500">{p.freelancer_profiles?.payout_upi_id || 'Bank'}</p>
                  </td>
                  <td className="py-4 px-4">{p.events?.title}</td>
                  <td className="py-4 px-4 font-bold text-[#16A34A]">{formatInr(p.net_payout_amount)}</td>
                  <td className="py-4 px-4 font-mono text-xs">{p.transaction_reference || p.provider_payout_id || '—'}</td>
                  <td className="py-4 px-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="py-4 px-4 text-right space-x-2 whitespace-nowrap">
                    {['pending_verification', 'approved', 'failed', 'on_hold'].includes(p.status) && (
                      <button
                        onClick={() => handleDispatch(p.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111111] text-white text-xs font-semibold hover:bg-black/90"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Dispatch Payout
                      </button>
                    )}
                    {p.status !== 'paid' && p.status !== 'on_hold' && (
                      <button
                        onClick={() => handleReject(p.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Hold
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
