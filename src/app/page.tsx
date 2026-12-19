'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ShieldCheck,
  Zap,
  IndianRupee,
  Users,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Building2,
  Briefcase,
} from 'lucide-react';
import { PublicShell } from '@/components/shells';
import { EVENT_CATEGORIES, MANPOWER_ROLES } from '@/lib/demo-data';
import { useCrewx } from '@/lib/crewx-context';

export default function HomePage() {
  const { db, setActiveRole } = useCrewx();
  const [query, setQuery] = useState('');

  const matchingEvents = query
    ? db.events.filter(
        (e) =>
          e.title.toLowerCase().includes(query.toLowerCase()) ||
          e.city.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  return (
    <PublicShell>
      {/* Hero */}
      <section className="bg-[#111111] text-white py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF6B2C]/20 text-[#FF6B2C] text-xs font-bold mb-6">
            <MapPin className="w-3.5 h-3.5" /> Launching in Chennai · Expanding to Bengaluru
          </span>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight">
            EVERY EVENT. <span className="text-[#FF6B2C]">EVERY CREW.</span>
          </h1>
          <p className="text-gray-300 text-base sm:text-lg max-w-2xl mx-auto mt-4">
            CREWX directly connects event organisers with verified promoters, hostesses, hospitality teams, and technical crew — zero broker chains, transparent pricing, and 100% protected worker payouts.
          </p>

          {/* Discovery Search */}
          <div className="max-w-xl mx-auto mt-8 bg-white rounded-2xl p-2 flex items-center gap-2 shadow-xl">
            <Search className="w-5 h-5 text-gray-400 ml-2 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events or roles in Chennai, Bengaluru..."
              className="flex-1 text-sm text-[#111111] outline-none px-2 py-2"
            />
            <Link
              href={`/manpower/jobs${query ? `?q=${encodeURIComponent(query)}` : ''}`}
              className="px-4 py-2.5 rounded-xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white text-xs font-bold whitespace-nowrap"
            >
              Find Jobs
            </Link>
          </div>

          {matchingEvents.length > 0 && (
            <div className="max-w-xl mx-auto mt-2 bg-white text-[#111111] rounded-xl shadow-lg p-3 text-left space-y-1.5">
              {matchingEvents.slice(0, 4).map((e) => (
                <Link
                  key={e.id}
                  href="/manpower/jobs"
                  className="block p-2 rounded-lg hover:bg-gray-100 text-xs font-semibold"
                >
                  {e.title} <span className="text-gray-500">· {e.city} ({e.eventDate})</span>
                </Link>
              ))}
            </div>
          )}

          {/* Separate Role Entry Points */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/client/dashboard"
              onClick={() => setActiveRole('client')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white font-bold text-sm"
            >
              <Building2 className="w-4 h-4" /> Hire Event Crew (Client)
            </Link>
            <Link
              href="/manpower/dashboard"
              onClick={() => setActiveRole('freelancer')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#111111] hover:bg-gray-100 font-bold text-sm"
            >
              <Briefcase className="w-4 h-4" /> Find Event Jobs (Manpower)
            </Link>
            <Link
              href="/operations/dashboard"
              onClick={() => setActiveRole('operations_manager')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 text-white hover:bg-white/10 font-bold text-sm"
            >
              Operations Portal
            </Link>
            <Link
              href="/admin/dashboard"
              onClick={() => setActiveRole('super_admin')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 text-white hover:bg-white/10 font-bold text-sm"
            >
              Admin Control
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl sm:text-3xl font-black text-[#111111] text-center">How CREWX Works</h2>
        <p className="text-sm text-gray-500 text-center mt-2">Direct, broker-free event staffing in 4 clear steps.</p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mt-10">
          {[
            { step: '01', title: 'Post Requirements', desc: 'Organisers submit event details, multiple roles, shifts, and worker pay.' },
            { step: '02', title: 'Transparent Quote', desc: 'CREWX adds a disclosed platform fee (10%–40%) on top — never from worker pay.' },
            { step: '03', title: 'Verified Crew Match', desc: 'Direct selection or CREWX-assisted shortlisting with OTP attendance tracking.' },
            { step: '04', title: 'Protected Payouts', desc: 'Workers receive 100% of their agreed payout after attendance verification.' },
          ].map((s) => (
            <div key={s.step} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <span className="text-xs font-black text-[#FF6B2C]">{s.step}</span>
              <h3 className="font-bold text-[#111111] mt-2">{s.title}</h3>
              <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why CREWX / Benefits */}
      <section className="bg-white border-y border-gray-200 py-16 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-3xl bg-[#F7F8FA] p-8 border border-gray-200">
            <h3 className="text-xl font-black text-[#111111]">Benefits for Event Clients</h3>
            <ul className="mt-4 space-y-3 text-sm text-gray-700">
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" /> Multi-role staffing (promoters, hostesses, volunteers, technical crew) in one event.</li>
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" /> Direct selection OR CREWX-assisted operations recruitment.</li>
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" /> Transparent GST-itemized quotations with immutable booking snapshots.</li>
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" /> Live OTP check-in/out attendance & rapid replacement requests.</li>
            </ul>
            <Link href="/for-clients" className="inline-flex items-center gap-1.5 mt-6 text-sm font-bold text-[#FF6B2C]">
              Explore Client Portal <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="rounded-3xl bg-[#111111] text-white p-8">
            <h3 className="text-xl font-black">Benefits for Freelancers & Crew</h3>
            <ul className="mt-4 space-y-3 text-sm text-gray-300">
              <li className="flex gap-2"><ShieldCheck className="w-4 h-4 text-[#FF6B2C] shrink-0 mt-0.5" /> Zero broker chains — apply directly to verified event gigs.</li>
              <li className="flex gap-2"><IndianRupee className="w-4 h-4 text-[#FF6B2C] shrink-0 mt-0.5" /> 100% of your agreed payout — zero hidden commission deductions.</li>
              <li className="flex gap-2"><Zap className="w-4 h-4 text-[#FF6B2C] shrink-0 mt-0.5" /> Free job access during launch — no subscription paywall.</li>
              <li className="flex gap-2"><Users className="w-4 h-4 text-[#FF6B2C] shrink-0 mt-0.5" /> Clear reporting time, food, transport & shift details before applying.</li>
            </ul>
            <Link href="/for-freelancers" className="inline-flex items-center gap-1.5 mt-6 text-sm font-bold text-[#FF6B2C]">
              Explore Manpower App <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Event Categories & Roles */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-black text-[#111111] text-center">16 Event Categories · 20 Manpower Roles</h2>
        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {EVENT_CATEGORIES.map((c) => (
            <span key={c.slug} className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-700">
              {c.name}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {MANPOWER_ROLES.slice(0, 10).map((r) => (
            <span key={r} className="px-3 py-1 rounded-full bg-[#FFF2EC] text-[#FF6B2C] text-[11px] font-bold">
              {r}
            </span>
          ))}
        </div>
      </section>

      {/* Chennai Launch Banner */}
      <section className="max-w-6xl mx-auto px-4 pb-8">
        <div className="rounded-3xl bg-gradient-to-r from-[#FF6B2C] to-[#E85A1E] text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest opacity-90">Initial Launch City</p>
            <h2 className="text-3xl font-black mt-1">Now Live in Chennai, Tamil Nadu</h2>
            <p className="text-sm opacity-90 mt-2 max-w-xl">
              From Chennai Trade Centre conferences and Chepauk matchday activations to ECR weddings and college fests — expanding next to Bengaluru.
            </p>
          </div>
          <Link href="/contact" className="px-6 py-3 rounded-xl bg-[#111111] text-white font-bold text-sm whitespace-nowrap">
            Partner With CREWX
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
