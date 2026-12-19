'use client';

import { useCrewx } from '@/lib/crewx-context';

export default function AdminSettingsPage() {
  const { db, resetDemoData } = useCrewx();
  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-3 text-sm">
      <h1 className="text-xl font-black">Platform Settings</h1>
      <p><strong>Pilot Cities:</strong> {db.settings.pilotCities.join(', ')}</p>
      <p><strong>Default Commission:</strong> {db.settings.defaultCommissionPercent}% (Allowed: 10%–40%)</p>
      <p><strong>Tax Rate (GST on Fee):</strong> {db.settings.taxPercent}%</p>
      <p><strong>Payment Provider Mode:</strong> <span className="font-mono">{db.settings.paymentProviderMode}</span></p>
      <p><strong>Free Cancellation Window:</strong> {db.settings.cancellationFreeHours} hours</p>
    </div>
  );
}
