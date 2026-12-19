'use client';

import React from 'react';
import { getStatusBadgeTone, formatStatusLabel, type BadgeTone } from '@crewx/shared-ui';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-gray-100 text-gray-700 border-gray-200',
  success: 'bg-green-50 text-green-700 border-green-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  error: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  brand: 'bg-orange-50 text-[#FF6B2C] border-orange-200',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = getStatusBadgeTone(status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${TONE_CLASSES[tone]}`}
    >
      {label ?? formatStatusLabel(status)}
    </span>
  );
}

export function CrewxLogo({ subtitle = 'OPERATIONS' }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-[#FF6B2C] flex items-center justify-center shadow-sm">
        <span className="text-white font-black text-lg tracking-tighter">C</span>
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <span className="font-black tracking-tight text-lg leading-none text-white">CREWX</span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-[#FF6B2C] tracking-wider">
            {subtitle}
          </span>
        </div>
        <p className="text-[10px] text-gray-400 tracking-widest mt-0.5">EVERY EVENT. EVERY CREW.</p>
      </div>
    </div>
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
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-[#111111] mt-2">{value}</p>
          {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
        <div className="p-2.5 rounded-xl bg-[#FFF2EC] text-[#FF6B2C]">{icon}</div>
      </div>
    </div>
  );
}

export function LoadingState({ message = 'Loading CREWX operations data...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
      <div className="w-8 h-8 border-2 border-[#FF6B2C] border-t-transparent rounded-full animate-spin mb-3" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center">
      <p className="text-base font-semibold text-[#111111]">{title}</p>
      <p className="text-sm text-gray-500 mt-1">{description}</p>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-4">
      <p className="text-sm text-red-700 font-medium">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}
