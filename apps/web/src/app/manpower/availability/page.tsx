'use client';

import { useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerAvailabilityPage() {
  const { db, activeFreelancerId, toggleAvailability } = useCrewx();
  const fl = db.freelancers.find((f) => f.id === activeFreelancerId) ?? db.freelancers[0];
  const [date, setDate] = useState(new Date(Date.now() + 86400_000).toISOString().slice(0, 10));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Availability Calendar</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap gap-3 items-center">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-4 py-2 rounded-xl border border-gray-300 text-sm" />
        <button onClick={() => toggleAvailability(fl.id, date, true)} className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold">Mark Available</button>
        <button onClick={() => toggleAvailability(fl.id, date, false)} className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-bold">Mark Unavailable</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5"><h2 className="font-bold text-sm mb-2">Available Dates</h2><div className="flex flex-wrap gap-2">{fl.availableDates.map((d) => <StatusBadge key={d} status="verified" label={d} />)}</div></div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5"><h2 className="font-bold text-sm mb-2">Unavailable Dates</h2><div className="flex flex-wrap gap-2">{fl.unavailableDates.map((d) => <StatusBadge key={d} status="suspended" label={d} />)}</div></div>
      </div>
    </div>
  );
}
