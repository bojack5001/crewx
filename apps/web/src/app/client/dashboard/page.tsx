'use client';

import Link from 'next/link';
import { CalendarDays, Users, Clock, IndianRupee, Plus, ArrowRight } from 'lucide-react';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { KpiCard, StatusBadge } from '@/components/ui';

export default function ClientDashboardPage() {
  const { db, activeClientId } = useCrewx();
  const client = db.clients.find((c) => c.id === activeClientId) ?? db.clients[0];
  const myEvents = db.events.filter((e) => e.clientId === client.id);
  const myBookings = db.bookings.filter((b) => b.clientId === client.id);
  const myQuotes = db.commissionSnapshots.filter((q) => myEvents.some((e) => e.id === q.eventId));
  const myPayments = db.payments.filter((p) => p.clientId === client.id);
  const today = new Date().toISOString().slice(0, 10);
  const pendingDue = myPayments.reduce((s, p) => s + Math.max(0, p.amountDue - p.amountPaid), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-[#111111]">Welcome, {client.companyName}</h1>
            <StatusBadge status={client.verificationStatus} />
          </div>
          <p className="text-xs text-gray-500 mt-1">{client.city} · Subscription: <strong className="uppercase">{client.subscriptionTier}</strong></p>
        </div>
        <Link href="/client/events/create" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white text-xs font-bold">
          <Plus className="w-4 h-4" /> Create Event
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard title="Total Events" value={myEvents.length} icon={<CalendarDays className="w-4 h-4" />} />
        <KpiCard title="Active Events" value={myEvents.filter((e) => ['recruiting', 'confirmed', 'in_progress'].includes(e.status)).length} icon={<Clock className="w-4 h-4" />} />
        <KpiCard title="Upcoming" value={myEvents.filter((e) => e.eventDate >= today && e.status !== 'cancelled').length} icon={<CalendarDays className="w-4 h-4" />} />
        <KpiCard title="Completed" value={myEvents.filter((e) => e.status === 'completed').length} icon={<CalendarDays className="w-4 h-4" />} />
        <KpiCard title="Workers Booked" value={myBookings.length} icon={<Users className="w-4 h-4" />} />
        <KpiCard title="Pending Quotes" value={myQuotes.filter((q) => q.status === 'sent').length} icon={<Clock className="w-4 h-4" />} />
        <KpiCard title="Pending Payments" value={formatInr(pendingDue)} icon={<IndianRupee className="w-4 h-4" />} />
        <KpiCard title="Shortlisted Crew" value={db.applications.filter((a) => a.status === 'shortlisted').length} icon={<Users className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-bold text-[#111111]">Recent Events</h2>
            <Link href="/client/events" className="text-xs font-bold text-[#FF6B2C] inline-flex items-center gap-1">View All <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="space-y-3">
            {myEvents.slice(0, 4).map((ev) => (
              <Link key={ev.id} href={`/client/events/${ev.id}`} className="block p-3.5 rounded-xl bg-[#F7F8FA] hover:bg-orange-50/50 border border-gray-200/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[#111111] truncate">{ev.title}</span>
                  <StatusBadge status={ev.status} />
                </div>
                <p className="text-xs text-gray-500 mt-1">{ev.eventDate} · {ev.venue}, {ev.city}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-bold text-[#111111] mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
            <Link href="/client/applications" className="p-3.5 rounded-xl bg-[#F7F8FA] hover:bg-gray-100 border border-gray-200">Review Applications</Link>
            <Link href="/client/candidates" className="p-3.5 rounded-xl bg-[#F7F8FA] hover:bg-gray-100 border border-gray-200">Browse Verified Crew</Link>
            <Link href="/client/shortlist" className="p-3.5 rounded-xl bg-[#F7F8FA] hover:bg-gray-100 border border-gray-200">View Shortlist</Link>
            <Link href="/client/quotations" className="p-3.5 rounded-xl bg-[#F7F8FA] hover:bg-gray-100 border border-gray-200">Quotations & Fees</Link>
            <Link href="/client/payments" className="p-3.5 rounded-xl bg-[#F7F8FA] hover:bg-gray-100 border border-gray-200">Payments & Balances</Link>
            <Link href="/client/invoices" className="p-3.5 rounded-xl bg-[#F7F8FA] hover:bg-gray-100 border border-gray-200">Download Invoices</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
