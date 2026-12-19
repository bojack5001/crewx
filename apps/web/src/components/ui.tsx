'use client';

import React from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { formatStatusLabel, getStatusBadgeTone, type BadgeTone } from '@crewx/shared-ui';
import { useCrewx } from '@/lib/crewx-context';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-gray-100 text-gray-700 border-gray-200',
  success: 'bg-green-50 text-green-700 border-green-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  error: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  brand: 'bg-orange-50 text-[#FF6B2C] border-orange-200',
};

export function CrewxLogo({
  subtitle,
  dark = false,
}: {
  subtitle?: string;
  dark?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-[#FF6B2C] flex items-center justify-center shadow-sm shrink-0">
        <span className="text-white font-black text-lg tracking-tighter">C</span>
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <span className={`font-black tracking-tight text-lg leading-none ${dark ? 'text-white' : 'text-[#111111]'}`}>
            CREWX
          </span>
          {subtitle && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FF6B2C]/15 text-[#FF6B2C] tracking-wider uppercase">
              {subtitle}
            </span>
          )}
        </div>
        <p className={`text-[10px] tracking-widest mt-0.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
          EVERY EVENT. EVERY CREW.
        </p>
      </div>
    </div>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = getStatusBadgeTone(status);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${TONE_MAP[tone]}`}>
      {label ?? formatStatusLabel(status)}
    </span>
  );
}

export function KpiCard({
  title,
  value,
  hint,
  icon,
}: {
  title: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 truncate">{title}</p>
          <p className="text-2xl font-black text-[#111111] mt-1.5">{value}</p>
          {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
        {icon && <div className="p-2.5 rounded-xl bg-[#FFF2EC] text-[#FF6B2C] shrink-0">{icon}</div>}
      </div>
    </div>
  );
}

export function DemoBanner() {
  const { setActiveRole, resetDemoData } = useCrewx();
  return (
    <div className="bg-[#111111] text-white text-xs px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
      <div className="flex items-center gap-2">
        <span className="px-2 py-0.5 rounded-full bg-[#FF6B2C] text-white font-bold text-[10px]">
          DEMO MODE
        </span>
        <span className="text-gray-300">
          Local interactive seed data active. No real payments, OTPs, or payouts are executed.
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-gray-400 hidden sm:inline">Switch Role:</span>
        <Link href="/client/dashboard" onClick={() => setActiveRole('client')} className="hover:text-[#FF6B2C] font-semibold">Client</Link>
        <Link href="/manpower/dashboard" onClick={() => setActiveRole('freelancer')} className="hover:text-[#FF6B2C] font-semibold">Manpower</Link>
        <Link href="/operations/dashboard" onClick={() => setActiveRole('operations_manager')} className="hover:text-[#FF6B2C] font-semibold">Operations</Link>
        <Link href="/admin/dashboard" onClick={() => setActiveRole('super_admin')} className="hover:text-[#FF6B2C] font-semibold">Admin</Link>
        <button
          onClick={resetDemoData}
          title="Reset Demo Data"
          className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center">
      <p className="text-base font-bold text-[#111111]">{title}</p>
      <p className="text-sm text-gray-500 mt-1">{description}</p>
    </div>
  );
}
