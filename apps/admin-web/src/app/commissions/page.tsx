'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, ShieldCheck, History, Calculator } from 'lucide-react';
import type { AuditLog, CommissionRule, CommissionSnapshot } from '@crewx/shared-types';
import {
  commissionRuleSchema,
  MAX_COMMISSION_PERCENT,
  MIN_COMMISSION_PERCENT,
} from '@crewx/shared-validation';
import { calculateQuotation, formatInr } from '@crewx/business-logic';
import { z } from 'zod';
import { getSupabaseClient } from '@/lib/supabase';
import { useAdminAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, ErrorBanner } from '@/components/ui';

type CommissionForm = z.infer<typeof commissionRuleSchema>;

export default function AdminCommissionPage() {
  const { can } = useAdminAuth();
  const [rules, setRules] = useState<CommissionRule[]>([]);
  const [snapshots, setSnapshots] = useState<CommissionSnapshot[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [events, setEvents] = useState<Array<{ id: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [previewWorkerTotal, setPreviewWorkerTotal] = useState(20000);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommissionForm>({
    resolver: zodResolver(commissionRuleSchema),
    defaultValues: {
      name: '',
      category: 'default',
      event_id: null,
      commission_percent: 20,
      effective_from: new Date().toISOString().slice(0, 10),
      reason: '',
      approval_status: 'approved',
    },
  });

  const watchedPercent = Number(watch('commission_percent')) || 20;
  const clampedPercent = Math.min(MAX_COMMISSION_PERCENT, Math.max(MIN_COMMISSION_PERCENT, watchedPercent));
  const previewQuote = calculateQuotation({
    items: [{ jobRole: 'Preview Workforce', quantity: 1, workerPayoutPerPerson: Math.max(300, previewWorkerTotal) }],
    commissionPercent: clampedPercent,
    taxPercent: 18,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [rulesRes, snapRes, auditRes, evtsRes] = await Promise.all([
        supabase.from('commission_rules').select('*').order('created_at', { ascending: false }),
        supabase.from('commission_snapshots').select('*').order('locked_at', { ascending: false }),
        supabase
          .from('audit_logs')
          .select('*')
          .in('entity_type', ['commission_rules', 'commission_settings'])
          .order('created_at', { ascending: false })
          .limit(30),
        supabase.from('events').select('id, title').order('created_at', { ascending: false }),
      ]);
      if (rulesRes.error) throw rulesRes.error;
      setRules((rulesRes.data ?? []) as CommissionRule[]);
      setSnapshots((snapRes.data ?? []) as CommissionSnapshot[]);
      setAuditLogs((auditRes.data ?? []) as AuditLog[]);
      setEvents(evtsRes.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load commission engine');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onSubmit = async (values: CommissionForm) => {
    setSubmitMsg(null);
    const supabase = getSupabaseClient();
    const { data, error: fnErr } = await supabase.functions.invoke('update-commission', {
      body: {
        name: values.name,
        category: values.category,
        event_id: values.category === 'event_override' ? values.event_id : null,
        commission_percent: values.commission_percent,
        effective_from: values.effective_from,
        reason: values.reason,
        approval_status: values.approval_status,
      },
    });
    if (fnErr || data?.error) {
      setSubmitMsg(`Rejected: ${fnErr?.message || data?.error}`);
      return;
    }
    setSubmitMsg('Commission rule saved and audited. Existing confirmed quotation snapshots remain unchanged.');
    reset({
      name: '',
      category: 'default',
      event_id: null,
      commission_percent: 20,
      effective_from: new Date().toISOString().slice(0, 10),
      reason: '',
      approval_status: 'approved',
    });
    loadData();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Commission Management Engine</h1>
          <p className="text-sm text-gray-500">
            Configure platform service fees (strictly 10%–40%). Never deducted from agreed worker payouts.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-green-50 border border-green-200 text-xs font-semibold text-green-800">
          <ShieldCheck className="w-4 h-4" />
          10% Min / 40% Max Enforced at UI, Edge & PostgreSQL
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#111111]">Configure / Override Commission Rule</h2>
          {submitMsg && (
            <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs font-medium text-[#111111]">
              {submitMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Rule Name</label>
              <input
                {...register('name')}
                placeholder="e.g. Q4 Bulk Recruitment Tier"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
              />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Rule Category</label>
              <select
                {...register('category')}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white"
              >
                <option value="default">Default Platform Commission</option>
                <option value="bulk_recruitment">Large Bulk Recruitment (10–15%)</option>
                <option value="regular_promoter">Regular Promoter Recruitment (15–20%)</option>
                <option value="hospitality_staffing">Hospitality Staffing (20–25%)</option>
                <option value="technical_staffing">Technical Staffing (20–30%)</option>
                <option value="urgent_recruitment">Urgent Recruitment (25–35%)</option>
                <option value="complex_assisted">Complex Assisted Recruitment (30–40%)</option>
                <option value="enterprise_client">Enterprise Client</option>
                <option value="event_override">Individual Event Override</option>
              </select>
            </div>
          </div>

          {watch('category') === 'event_override' && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Target Event</label>
              <select
                {...register('event_id')}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white"
              >
                <option value="">Select event...</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="p-4 rounded-xl bg-[#F7F8FA] border border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700">
                Commission Percentage (Allowed: 10% – 40%)
              </label>
              <span className="text-lg font-black text-[#FF6B2C]">{watchedPercent}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={40}
              step={0.5}
              value={clampedPercent}
              onChange={(e) => setValue('commission_percent', Number(e.target.value), { shouldValidate: true })}
              className="w-full accent-[#FF6B2C]"
            />
            <div className="flex items-center gap-3">
              <input
                type="number"
                step="0.5"
                {...register('commission_percent')}
                className="w-32 px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold"
              />
              <div className="flex flex-wrap gap-1.5">
                {[10, 15, 20, 25, 30, 35, 40].map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setValue('commission_percent', preset, { shouldValidate: true })}
                    className="px-2.5 py-1 rounded-lg border border-gray-300 bg-white text-xs font-semibold hover:border-[#FF6B2C]"
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
            {errors.commission_percent && (
              <p className="text-xs text-red-600 font-semibold">{errors.commission_percent.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Effective Date</label>
              <input
                type="date"
                {...register('effective_from')}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Approval Status</label>
              <select
                {...register('approval_status')}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white"
              >
                <option value="approved">Approved (Immediate)</option>
                <option value="pending">Pending Finance Approval</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Audit Reason / Remarks</label>
            <textarea
              rows={2}
              {...register('reason')}
              placeholder="Document commercial justification for audit trail..."
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
            />
            {errors.reason && <p className="text-xs text-red-600 mt-1">{errors.reason.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !can('commission.write')}
            className="w-full py-3 rounded-xl bg-[#111111] hover:bg-black/90 text-white font-semibold text-sm disabled:opacity-50"
          >
            {isSubmitting ? 'Saving & Auditing...' : 'Confirm & Save Commission Rule'}
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#FF6B2C]" />
            <h2 className="text-base font-bold text-[#111111]">Live Quotation Preview</h2>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Sample Worker Payout Total (INR)
            </label>
            <input
              type="number"
              value={previewWorkerTotal}
              onChange={(e) => setPreviewWorkerTotal(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-semibold"
            />
          </div>

          <div className="space-y-2.5 pt-2 border-t border-gray-100 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Worker Payout Total (Protected)</span>
              <span className="font-bold text-[#16A34A]">{formatInr(previewQuote.workerPayoutTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">CREWX Commission ({previewQuote.commissionPercent}%)</span>
              <span className="font-bold text-[#FF6B2C]">{formatInr(previewQuote.crewxCommissionAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-2">
              <span className="text-gray-700 font-medium">Client Subtotal</span>
              <span className="font-bold">{formatInr(previewQuote.clientSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">GST (18% on Commission)</span>
              <span className="font-medium">{formatInr(previewQuote.taxAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base">
              <span className="font-bold text-[#111111]">Client Grand Total</span>
              <span className="font-black text-[#111111]">{formatInr(previewQuote.clientGrandTotal)}</span>
            </div>
          </div>
          <p className="text-[11px] text-gray-500 bg-gray-50 p-3 rounded-xl">
            Workers always receive 100% of {formatInr(previewQuote.workerPayoutTotal)}. CREWX commission is billed transparently to the client.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-[#111111] mb-4">Active Commission Rules</h2>
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <th className="py-2.5 px-3">Rule</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Rate</th>
              <th className="py-2.5 px-3">Effective From</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rules.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-3 font-semibold">{r.name}</td>
                <td className="py-3 px-3 text-xs">{r.category.replace('_', ' ')}</td>
                <td className="py-3 px-3 font-bold text-[#FF6B2C]">{r.commission_percent}%</td>
                <td className="py-3 px-3 text-xs">{r.effective_from}</td>
                <td className="py-3 px-3">
                  <StatusBadge status={r.approval_status} />
                </td>
                <td className="py-3 px-3 text-xs text-gray-600">{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm overflow-x-auto">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-4 h-4 text-[#16A34A]" />
            <h2 className="text-base font-bold text-[#111111]">Immutable Booking Commission Snapshots</h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500 uppercase">
                <th className="py-2 px-2">Rate</th>
                <th className="py-2 px-2">Worker Payout</th>
                <th className="py-2 px-2">CREWX Fee</th>
                <th className="py-2 px-2">Grand Total</th>
                <th className="py-2 px-2">Locked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {snapshots.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 px-2 font-bold">{s.commission_percent}%</td>
                  <td className="py-2.5 px-2">{formatInr(s.worker_payout_total)}</td>
                  <td className="py-2.5 px-2 text-[#FF6B2C] font-semibold">{formatInr(s.crewx_commission_amount)}</td>
                  <td className="py-2.5 px-2 font-semibold">{formatInr(s.client_grand_total)}</td>
                  <td className="py-2.5 px-2">
                    <StatusBadge status={s.is_locked ? 'verified' : 'pending'} label={s.is_locked ? 'Immutable' : 'Open'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm overflow-x-auto">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-[#FF6B2C]" />
            <h2 className="text-base font-bold text-[#111111]">Commission Audit Log</h2>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-xl bg-[#F7F8FA] text-xs border border-gray-200/70">
                <div className="flex justify-between font-semibold">
                  <span>{log.action} · {log.entity_type}</span>
                  <span className="text-gray-500">{new Date(log.created_at).toLocaleString('en-IN')}</span>
                </div>
                <p className="text-gray-600 mt-1">Reason: {log.reason || '—'}</p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Actor: {log.actor_user_id || 'System Seed'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
