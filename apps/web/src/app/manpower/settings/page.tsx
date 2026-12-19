'use client';

import { useCrewx } from '@/lib/crewx-context';

export default function ManpowerSettingsPage() {
  const { resetDemoData } = useCrewx();
  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <h1 className="text-xl font-black">Crew Settings</h1>
      <p className="text-xs text-gray-600">Manage preferences and Demo Mode state.</p>
      <button onClick={resetDemoData} className="px-4 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-bold">Reset Demo Data</button>
    </div>
  );
}
