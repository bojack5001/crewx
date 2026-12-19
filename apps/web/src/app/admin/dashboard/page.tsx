'use client';

import Link from 'next/link';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { KpiCard } from '@/components/ui';

export default function AdminDashboardPage() {
  const { db } = useCrewx();
  const grossCollections = db.payments.reduce((s, p) => s + p.amountPaid, 0);
  const workerLiability = db.commissionSnapshots.reduce((s, q) => s + q.workerPayoutTotal, 0);
  const crewxRevenue = db.commissionSnapshots.reduce((s, q) => s + q.crewxCommission, 0);
  const pendingPayouts = db.payouts.filter((p) => ['pending_verification', 'approved', 'processing'].includes(p.status)).reduce((s, p) => s + p.amount, 0);

  const revenueSeries = db.commissionSnapshots.map((s) => ({
    quote: s.quotationNumber.slice(-5),
    gross: s.grandTotal,
    commission: s.crewxCommission,
  }));

  const payoutSeries = ['pending_verification', 'approved', 'processing', 'paid'].map((status) => ({
    status: status.replace('_', ' '),
    amount: db.payouts.filter((p) => p.status === status).reduce((s, p) => s + p.amount, 0),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#111111]">Executive Admin Dashboard</h1>
          <p className="text-xs text-gray-500">Complete business, commission (10%–40%) & financial control plane</p>
        </div>
        <Link href="/admin/commission" className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">
          Open Commission Control Centre
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Total Users" value={db.users.length + db.freelancers.length} />
        <KpiCard title="Clients" value={db.clients.length} />
        <KpiCard title="Manpower" value={db.freelancers.length} />
        <KpiCard title="Verified Crew" value={db.freelancers.filter((f) => f.verificationStatus === 'verified').length} />
        <KpiCard title="Total Events" value={db.events.length} />
        <KpiCard title="Active Events" value={db.events.filter((e) => ['recruiting', 'confirmed', 'in_progress'].includes(e.status)).length} />
        <KpiCard title="Completed Events" value={db.events.filter((e) => e.status === 'completed').length} />
        <KpiCard title="Total Bookings" value={db.bookings.length} />
        <KpiCard title="Gross Collections" value={formatInr(grossCollections)} />
        <KpiCard title="Worker Liabilities" value={formatInr(workerLiability)} hint="100% protected" />
        <KpiCard title="CREWX Commission" value={formatInr(crewxRevenue)} hint="Platform revenue" />
        <KpiCard title="Pending Payouts" value={formatInr(pendingPayouts)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-bold text-sm mb-3">Quotation Value vs CREWX Commission (INR)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="quote" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="gross" stroke="#111111" fill="#11111122" name="Gross Quotation" />
                <Area type="monotone" dataKey="commission" stroke="#FF6B2C" fill="#FF6B2C33" name="CREWX Commission" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="font-bold text-sm mb-3">Worker Payout Performance (INR)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={payoutSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="amount" fill="#16A34A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
