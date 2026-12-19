'use client';

import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerWorkHistoryPage() {
  const { db, activeFreelancerId } = useCrewx();
  const completed = db.bookings.filter((b) => b.freelancerId === activeFreelancerId && b.status === 'completed');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Work History ({completed.length})</h1>
      {completed.map((b) => {
        const ev = db.events.find((e) => e.id === b.eventId);
        return (
          <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center">
            <div><p className="font-bold text-sm">{ev?.title}</p><p className="text-xs text-gray-500">{ev?.eventDate} · {formatInr(b.agreedPayout)}</p></div>
            <StatusBadge status="completed" />
          </div>
        );
      })}
    </div>
  );
}
