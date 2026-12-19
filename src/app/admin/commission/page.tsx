'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { calculateQuotation, formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';
import type { DemoCommissionRule } from '@/lib/demo-data';

export default function AdminCommissionPage() {
  const { db, saveCommissionRule } = useCrewx();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DemoCommissionRule['category']>('default');
  const [percent, setPercent] = useState(20);
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [previewPayout, setPreviewPayout] = useState(20000);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const clamped = Math.min(40, Math.max(10, Number(percent) || 10));
  const quote = calculateQuotation({
    items: [{ jobRole: 'Preview Crew', quantity: 1, workerPayoutPerPerson: Math.max(300, previewPayout) }],
    commissionPercent: clamped,
    taxPercent: db.settings.taxPercent,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveCommissionRule({
      name: name || `Rule (${category})`,
      category,
      commissionPercent: Number(percent),
      effectiveFrom,
      reason,
      approvalStatus: 'approved',
    });
    setMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setName('');
      setReason('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#111111]">Commission Control Centre (10%–40%)</h1>
          <p className="text-xs text-gray-500">Default: <strong>{db.settings.defaultCommissionPercent}%</strong> · Worker payout is NEVER reduced by CREWX commission.</p>
        </div>
        <Link href="/admin/commission/history" className="px-4 py-2 rounded-xl border border-gray-300 bg-white text-xs font-bold">View Full History</Link>
      </div>

      {msg && (
        <div className={`p-3 rounded-xl text-xs font-bold border ${msg.ok ? 'bg-green-50 text-green-800 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-bold text-base">Configure / Override Commission Rule</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Rule Name (e.g. Bulk Q1)" className="px-3.5 py-2 rounded-xl border border-gray-300 text-sm" />
            <select value={category} onChange={(e) => setCategory(e.target.value as DemoCommissionRule['category'])} className="px-3.5 py-2 rounded-xl border border-gray-300 text-sm bg-white">
              <option value="default">Default Commission</option>
              <option value="promoters">Promoters</option>
              <option value="hospitality">Hospitality</option>
              <option value="hostesses">Hostesses</option>
              <option value="volunteers">Volunteers</option>
              <option value="technical">Technical Crew</option>
              <option value="logistics">Logistics</option>
              <option value="bulk">Bulk Recruitment</option>
              <option value="urgent">Urgent Recruitment</option>
              <option value="assisted">Assisted Recruitment</option>
              <option value="enterprise">Enterprise Clients</option>
              <option value="event_override">Individual Event Override</option>
            </select>
          </div>
          <div className="p-4 rounded-xl bg-[#F7F8FA] border border-gray-200 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold">Commission % (Min 10% · Max 40%)</span>
              <span className="text-xl font-black text-[#FF6B2C]">{percent}%</span>
            </div>
            <input type="range" min={10} max={40} step={0.5} value={clamped} onChange={(e) => setPercent(Number(e.target.value))} className="w-full accent-[#FF6B2C]" />
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" step="0.5" value={percent} onChange={(e) => setPercent(Number(e.target.value))} className="w-28 px-3 py-1.5 rounded-lg border border-gray-300 text-sm font-bold" />
              {[10, 15, 20, 25, 30, 35, 40].map((v) => (
                <button type="button" key={v} onClick={() => setPercent(v)} className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-xs font-bold hover:border-[#FF6B2C]">{v}%</button>
              ))}
            </div>
          </div>
          <input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm" />
          <textarea required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Audit reason for commission change (min 5 chars)..." className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm" />
          <button type="submit" className="w-full py-3 rounded-xl bg-[#111111] text-white font-bold text-sm hover:bg-black/90">Confirm & Save Commission Rule</button>
        </form>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-bold text-base">Live Commission Calculator</h2>
          <div>
            <label className="text-xs font-bold text-gray-600">Worker Payout Total (₹)</label>
            <input type="number" value={previewPayout} onChange={(e) => setPreviewPayout(Number(e.target.value) || 0)} className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold" />
          </div>
          <div className="space-y-2 text-sm border-t pt-3">
            <div className="flex justify-between"><span className="text-gray-600">Worker Payout (Protected)</span><strong className="text-[#16A34A]">{formatInr(quote.workerPayoutTotal)}</strong></div>
            <div className="flex justify-between"><span className="text-gray-600">CREWX Earns ({quote.commissionPercent}%)</span><strong className="text-[#FF6B2C]">{formatInr(quote.crewxCommissionAmount)}</strong></div>
            <div className="flex justify-between border-t pt-2"><span>Client Subtotal</span><strong>{formatInr(quote.clientSubtotal)}</strong></div>
            <div className="flex justify-between"><span>GST (18% on Fee)</span><span>{formatInr(quote.taxAmount)}</span></div>
            <div className="flex justify-between border-t pt-2 text-base"><strong>Client Total</strong><strong>{formatInr(quote.clientGrandTotal)}</strong></div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 overflow-x-auto">
        <h2 className="font-bold text-base mb-3">Active Commission Rules ({db.commissionRules.length})</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-gray-500"><th className="py-2">Name</th><th className="py-2">Category</th><th className="py-2">Rate</th><th className="py-2">Status</th><th className="py-2">Reason</th></tr></thead>
          <tbody className="divide-y">{db.commissionRules.map((r) => (<tr key={r.id}><td className="py-2.5 font-bold">{r.name}</td><td className="py-2.5 text-xs">{r.category}</td><td className="py-2.5 font-black text-[#FF6B2C]">{r.commissionPercent}%</td><td className="py-2.5"><StatusBadge status={r.approvalStatus} /></td><td className="py-2.5 text-xs text-gray-600">{r.reason}</td></tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
