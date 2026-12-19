'use client';

import { useCrewx } from '@/lib/crewx-context';

export default function ManpowerNotificationsPage() {
  const { db, markNotificationsRead } = useCrewx();
  const list = db.notifications.filter((n) => n.role === 'freelancer' || n.role === 'all');
  return (
    <div className="space-y-4">
      <div className="flex justify-between"><h1 className="text-2xl font-black">Notifications</h1><button onClick={markNotificationsRead} className="text-xs font-bold text-[#FF6B2C]">Mark all read</button></div>
      {list.map((n) => (<div key={n.id} className="bg-white rounded-2xl border border-gray-200 p-4"><p className="font-bold text-sm">{n.title}</p><p className="text-xs text-gray-600 mt-1">{n.body}</p></div>))}
    </div>
  );
}
