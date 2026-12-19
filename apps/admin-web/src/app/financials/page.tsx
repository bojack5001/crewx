'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Landmark, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { FinancialLedgerEntry } from '@crewx/shared-types';
import { formatInr, verifyLedgerBalance } from '@crewx/business-logic';
import { getSupabaseClient } from '@/lib/supabase';
import { KpiCard, StatusBadge, LoadingState, ErrorBanner } from '@/components/ui';

export default function AdminFinancialsPage() {
  const [ledger, setLedger] = useState<FinancialLedgerEntry[]>([]);
  const [payments, setPayments] = useState<
    Array<{ id: string; payment_type: string; amount_due: number; amount_paid: number; status: string; client_profiles?: { company_name: string } }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFinancials = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [ledRes, payRes] = await Promise.all([
        supabase.from('financial_ledger').select('*').order('created_at', { ascending: false }),
        supabase
          .from('payments')
          .select('id, payment_type, amount_due, amount_paid, status, client_profiles(company_name)')
          .order('created_at', { ascending: false }),
      ]);
      if (ledRes.error) throw ledRes.error;
      setLedger((ledRes.data ?? []) as FinancialLedgerEntry[]);
      setPayments((payRes.data ?? []) as unknown as typeof payments);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load financials');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinancials();
  }, [loadFinancials]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadFinancials} />;

  const sumByType = (t: FinancialLedgerEntry['entry_type']) =>
    ledger.filter((l) => l.entry_type === t).reduce((s, l) => s + Number(l.amount), 0);

  const balanceCheck = verifyLedgerBalance(ledger);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Financials & Double-Entry Ledger</h1>
          <p className="text-sm text-gray-500">
            Strictly separates client collections, worker payout liabilities, CREWX commission revenue, and taxes
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border ${
            balanceCheck.isBalanced
              ? 'bg-green-50 text-green-800 border-green-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {balanceCheck.isBalanced ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          Ledger Reconciliation: {balanceCheck.isBalanced ? 'Balanced (₹0.00 diff)' : `Diff ${formatInr(balanceCheck.difference)}`}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Client Funds Received" value={formatInr(sumByType('client_funds_received'))} icon={<Landmark className="w-5 h-5" />} />
        <KpiCard title="Worker Payout Liabilities" value={formatInr(sumByType('worker_payout_liability'))} icon={<Landmark className="w-5 h-5" />} />
        <KpiCard title="CREWX Platform Revenue" value={formatInr(sumByType('crewx_platform_revenue'))} icon={<Landmark className="w-5 h-5" />} />
        <KpiCard title="GST Tax Liabilities" value={formatInr(sumByType('tax_liability'))} icon={<Landmark className="w-5 h-5" />} />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-[#111111] mb-4">Client Payments</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <th className="py-2.5 px-3">Client</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Amount Due</th>
              <th className="py-2.5 px-3">Paid</th>
              <th className="py-2.5 px-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="py-3 px-3 font-semibold">{p.client_profiles?.company_name}</td>
                <td className="py-3 px-3 capitalize">{p.payment_type}</td>
                <td className="py-3 px-3">{formatInr(p.amount_due)}</td>
                <td className="py-3 px-3 font-semibold">{formatInr(p.amount_paid)}</td>
                <td className="py-3 px-3">
                  <StatusBadge status={p.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-[#111111] mb-4">Separated Financial Ledger Entries</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 uppercase text-gray-500">
              <th className="py-2.5 px-3">Reference</th>
              <th className="py-2.5 px-3">Entry Type</th>
              <th className="py-2.5 px-3">Direction</th>
              <th className="py-2.5 px-3">Amount</th>
              <th className="py-2.5 px-3">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ledger.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 px-3 font-mono">{l.reference_id}</td>
                <td className="py-2.5 px-3 font-semibold">{l.entry_type.replace(/_/g, ' ')}</td>
                <td className="py-2.5 px-3 uppercase">{l.direction}</td>
                <td className="py-2.5 px-3 font-bold">{formatInr(l.amount)}</td>
                <td className="py-2.5 px-3 text-gray-600">{l.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
