'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { calculateQuotation, formatInr } from '@crewx/business-logic';
import { EVENT_CATEGORIES, MANPOWER_ROLES } from '@/lib/demo-data';
import { useCrewx } from '@/lib/crewx-context';
import type { EventCategorySlug, RecruitmentMode } from '@crewx/shared-types';

export default function CreateEventWizardPage() {
  const router = useRouter();
  const { createEvent, activeClientId, db } = useCrewx();
  const [step, setStep] = useState(1);

  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState<EventCategorySlug>('corporate_events');
  const [description, setDescription] = useState('');
  const [venue, setVenue] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Chennai');
  const [mapsUrl, setMapsUrl] = useState('');
  const [eventDate, setEventDate] = useState(new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [recruitmentMode, setRecruitmentMode] = useState<RecruitmentMode>('crewx_assisted');
  const [isUrgent, setIsUrgent] = useState(false);

  const [reqs, setReqs] = useState([
    {
      jobRole: 'Promoters',
      quantityRequired: 20,
      shiftHours: 8,
      workerPayout: 1200,
      skills: 'Promoters, Communication',
      experienceYears: 1,
      languages: 'Tamil, English',
      dressCode: 'Black blazer & formal shoes',
      food: true,
      transport: true,
      accommodation: false,
      instructions: 'Report 45 mins prior to shift.',
    },
  ]);

  const totalWorkers = reqs.reduce((s, r) => s + Number(r.quantityRequired), 0);
  const pct = isUrgent ? 30 : totalWorkers >= 25 ? 12.5 : db.settings.defaultCommissionPercent;
  const quote = calculateQuotation({
    items: reqs.map((r) => ({ jobRole: r.jobRole, quantity: Math.max(1, r.quantityRequired), workerPayoutPerPerson: Math.max(300, r.workerPayout) })),
    commissionPercent: pct,
    taxPercent: db.settings.taxPercent,
    advancePercent: db.settings.advancePercent,
  });

  const submit = () => {
    const created = createEvent(
      { clientId: activeClientId, title: title || 'New CREWX Event', categorySlug, description, venue: venue || 'Chennai Trade Centre', address, city, mapsUrl, eventDate, startTime, endTime, recruitmentMode, isUrgent },
      reqs.map((r) => ({
        jobRole: r.jobRole,
        quantityRequired: Number(r.quantityRequired),
        shiftHours: Number(r.shiftHours),
        workerPayout: Number(r.workerPayout),
        skills: r.skills.split(',').map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(r.experienceYears),
        languages: r.languages.split(',').map((s) => s.trim()).filter(Boolean),
        dressCode: r.dressCode,
        food: r.food,
        transport: r.transport,
        accommodation: r.accommodation,
        instructions: r.instructions,
      }))
    );
    router.push(`/client/events/${created.id}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#111111]">Create Event & Manpower Request</h1>
        <p className="text-xs text-gray-500">Step {step} of 5 · Transparent quotation calculated before submission</p>
      </div>

      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className={`h-1.5 flex-1 rounded-full ${step >= n ? 'bg-[#FF6B2C]' : 'bg-gray-200'}`} />
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
        {step === 1 && (
          <>
            <h2 className="font-bold text-lg">Step 1: Event Details</h2>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event Name (e.g. Corporate Annual Day)" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value as EventCategorySlug)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm bg-white">
              {EVENT_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Event description..." className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue Name" className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Complete Address" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <input value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} placeholder="Google Maps Location URL (optional)" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <div className="grid grid-cols-3 gap-3">
              <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="px-3 py-2.5 rounded-xl border border-gray-300 text-sm" />
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="px-3 py-2.5 rounded-xl border border-gray-300 text-sm" />
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="px-3 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-lg">Step 2: Workforce Requirements (20 Roles)</h2>
              <button
                type="button"
                onClick={() => setReqs((p) => [...p, { ...p[0], jobRole: 'Hostesses & Hospitality Professionals', quantityRequired: 10, workerPayout: 1500 }])}
                className="text-xs font-bold text-[#FF6B2C]"
              >
                + Add Role
              </button>
            </div>
            {reqs.map((r, i) => (
              <div key={i} className="p-4 rounded-xl bg-[#F7F8FA] border border-gray-200 space-y-3">
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-[#111111]">Role #{i + 1}</span>
                  {reqs.length > 1 && <button type="button" onClick={() => setReqs((p) => p.filter((_, idx) => idx !== i))} className="text-xs text-red-600 font-bold">Remove</button>}
                </div>
                <select value={r.jobRole} onChange={(e) => setReqs((p) => p.map((x, idx) => idx === i ? { ...x, jobRole: e.target.value } : x))} className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white">
                  {MANPOWER_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <div><label className="text-[10px] font-bold">Quantity</label><input type="number" value={r.quantityRequired} onChange={(e) => setReqs((p) => p.map((x, idx) => idx === i ? { ...x, quantityRequired: Number(e.target.value) } : x))} className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm" /></div>
                  <div><label className="text-[10px] font-bold">Hours</label><input type="number" value={r.shiftHours} onChange={(e) => setReqs((p) => p.map((x, idx) => idx === i ? { ...x, shiftHours: Number(e.target.value) } : x))} className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm" /></div>
                  <div><label className="text-[10px] font-bold">Payout/Worker (₹)</label><input type="number" value={r.workerPayout} onChange={(e) => setReqs((p) => p.map((x, idx) => idx === i ? { ...x, workerPayout: Number(e.target.value) } : x))} className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm" /></div>
                </div>
                <div className="flex flex-wrap gap-4 text-xs font-semibold">
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={r.food} onChange={(e) => setReqs((p) => p.map((x, idx) => idx === i ? { ...x, food: e.target.checked } : x))} /> Food Provided</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={r.transport} onChange={(e) => setReqs((p) => p.map((x, idx) => idx === i ? { ...x, transport: e.target.checked } : x))} /> Transport</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={r.accommodation} onChange={(e) => setReqs((p) => p.map((x, idx) => idx === i ? { ...x, accommodation: e.target.checked } : x))} /> Accommodation</label>
                </div>
              </div>
            ))}
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="font-bold text-lg">Step 3: Recruitment Mode</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['direct_selection', 'crewx_assisted'] as const).map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setRecruitmentMode(m)}
                  className={`p-5 rounded-2xl border text-left ${recruitmentMode === m ? 'border-[#FF6B2C] bg-[#FFF2EC]' : 'border-gray-200 bg-white'}`}
                >
                  <p className="font-bold text-sm">{m === 'direct_selection' ? 'Direct Recruitment' : 'CREWX Assisted Recruitment'}</p>
                  <p className="text-xs text-gray-600 mt-1">{m === 'direct_selection' ? 'Review applicants and select crew directly.' : 'CREWX Operations sources, vets, and shares shortlisted crew.'}</p>
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold mt-2">
              <input type="checkbox" checked={isUrgent} onChange={(e) => setIsUrgent(e.target.checked)} />
              Mark as Urgent Mobilization (&lt;48h turnaround)
            </label>
          </>
        )}

        {step === 4 && (
          <>
            <h2 className="font-bold text-lg">Step 4: Transparent Budget & Quotation</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between"><span>Total Workers</span><strong>{totalWorkers}</strong></div>
              <div className="flex justify-between"><span>Worker Payout Total (100% Protected)</span><strong className="text-[#16A34A]">{formatInr(quote.workerPayoutTotal)}</strong></div>
              <div className="flex justify-between"><span>CREWX Service Fee ({quote.commissionPercent}%)</span><strong className="text-[#FF6B2C]">{formatInr(quote.crewxCommissionAmount)}</strong></div>
              <div className="flex justify-between border-t pt-2"><span>Client Subtotal</span><strong>{formatInr(quote.clientSubtotal)}</strong></div>
              <div className="flex justify-between"><span>GST (18% on Service Fee)</span><strong>{formatInr(quote.taxAmount)}</strong></div>
              <div className="flex justify-between border-t pt-2 text-base"><strong>Total Quotation</strong><strong>{formatInr(quote.clientGrandTotal)}</strong></div>
              <div className="flex justify-between text-xs text-gray-600"><span>Advance ({db.settings.advancePercent}%)</span><span>{formatInr(quote.advanceAmount)}</span></div>
              <div className="flex justify-between text-xs text-gray-600"><span>Balance</span><span>{formatInr(quote.remainingBalance)}</span></div>
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <h2 className="font-bold text-lg">Step 5: Review & Submit</h2>
            <p className="text-sm text-gray-700"><strong>{title || 'New CREWX Event'}</strong> · {city} · {eventDate} ({startTime}–{endTime})</p>
            <p className="text-sm text-gray-600">{totalWorkers} workers across {reqs.length} roles · Total Quotation: <strong>{formatInr(quote.clientGrandTotal)}</strong></p>
            <p className="text-xs text-green-700 bg-green-50 p-3 rounded-xl border border-green-200">
              Submitting registers this event and generates an itemized quotation using active platform commission rules (10%–40%).
            </p>
          </>
        )}

        <div className="flex justify-between pt-4 border-t border-gray-100">
          <button disabled={step === 1} onClick={() => setStep(step - 1)} className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold disabled:opacity-40">Back</button>
          {step < 5 ? (
            <button onClick={() => setStep(step + 1)} className="px-5 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-bold">Continue</button>
          ) : (
            <button onClick={submit} className="px-5 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Submit Event & Generate Quotation</button>
          )}
        </div>
      </div>
    </div>
  );
}
