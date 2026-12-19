'use client';

import { useState } from 'react';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerSupportPage() {
  const { db, createTicket } = useCrewx();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const myTickets = db.tickets.filter((t) => t.role === 'freelancer');
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">Crew Support & Dispute Desk</h1>
      <form
        onSubmit={(e) => { e.preventDefault(); createTicket({ createdByName: 'Arjun Karthik', role: 'freelancer', category: 'payment_dispute', priority: 'high', subject, description }); setSubject(''); setDescription(''); }}
        className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3"
      >
        <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full px-4 py-2 rounded-xl border border-gray-300 text-sm" />
        <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe payment issue or complaint..." className="w-full px-4 py-2 rounded-xl border border-gray-300 text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Submit Ticket</button>
      </form>
      <div className="space-y-2.5">{myTickets.map((t) => (<div key={t.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between"><div><p className="font-bold text-sm">{t.ticketNumber} · {t.subject}</p><p className="text-xs text-gray-600">{t.description}</p></div><StatusBadge status={t.status} /></div>))}</div>
    </div>
  );
}
