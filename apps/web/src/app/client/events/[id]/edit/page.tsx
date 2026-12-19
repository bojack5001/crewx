'use client';

import React, { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCrewx } from '@/lib/crewx-context';

export default function ClientEditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { db, updateEvent } = useCrewx();
  const ev = db.events.find((e) => e.id === id);
  const [title, setTitle] = useState(ev?.title ?? '');
  const [venue, setVenue] = useState(ev?.venue ?? '');
  const [description, setDescription] = useState(ev?.description ?? '');

  if (!ev) return <div className="p-6 bg-white rounded-2xl">Event not found.</div>;

  return (
    <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <h1 className="text-xl font-black text-[#111111]">Edit Event</h1>
      <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <input value={venue} onChange={(e) => setVenue(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
      <button onClick={() => { updateEvent(id, { title, venue, description }); router.push(`/client/events/${id}`); }} className="w-full py-3 rounded-xl bg-[#FF6B2C] text-white font-bold text-sm">Save Changes</button>
    </div>
  );
}
