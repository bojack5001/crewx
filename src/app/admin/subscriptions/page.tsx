'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function AdminSubscriptionsPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Subscription Plans</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {db.subscriptionPlans.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-5">
            <div className="flex justify-between"><h3 className="font-bold">{p.name}</h3><StatusBadge status={p.isActive ? 'active' : 'suspended'} /></div>
            <p className="text-xl font-black text-[#FF6B2C] mt-2">{p.isCustom ? 'Custom' : p.priceMonthly === 0 ? 'Free' : `${formatInr(p.priceMonthly)}/mo`}</p>
            <p className="text-xs text-gray-500 mt-1">Subscribers: {p.activeSubscribers}</p>
            <ul className="text-xs text-gray-600 mt-3 space-y-1">{p.features.map((f) => <li key={f}>• {f}</li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}
