'use client';

import Link from 'next/link';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useCrewx } from '@/lib/crewx-context';
import { KpiCard } from '@/components/ui';

export default function OperationsDashboardPage() {
  const { db } = useCrewx();
  const openVacancies = db.requirements.reduce((s, r) => s + Math.max(0, r.quantityRequired - r.quantitySelected), 0);
  const verifiedWorkers = db.freelancers.filter((f) => f.verificationStatus === 'verified').length;
  const pendingVerif = db.freelancers.filter((f) => f.verificationStatus === 'pending' || f.verificationStatus === 'under_review').length;

  const chartData = [
    { name: 'Clients', count: db.clients.length },
    { name: 'Crew', count: db.freelancers.length },
    { name: 'Verified', count: verifiedWorkers },
    { name: 'Apps', count: db.applications.length },
    { name: 'Bookings', count: db.bookings.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#111111]">Operations Dashboard</h1>
          <p className="text-xs text-gray-500">Live recruitment, verification, deployment & attendance control</p>
        </div>
        <Link href="/operations/recruitment/e-1" className="px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">
          Open Recruitment Control Centre
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Total Clients" value={db.clients.length} />
        <KpiCard title="Registered Crew" value={db.freelancers.length} />
        <KpiCard title="Verified Crew" value={verifiedWorkers} />
        <KpiCard title="Pending Verification" value={pendingVerif} />
        <KpiCard title="Active Events" value={db.events.filter((e) => ['recruiting', 'confirmed', 'in_progress'].includes(e.status)).length} />
        <KpiCard title="Open Vacancies" value={openVacancies} />
        <KpiCard title="Applications" value={db.applications.length} />
        <KpiCard title="Confirmed Workers" value={db.bookings.filter((b) => b.status === 'confirmed' || b.status === 'checked_in').length} />
        <KpiCard title="Pending Attendance" value={db.bookings.filter((b) => b.attendanceStatus === 'scheduled').length} />
        <KpiCard title="Completed Events" value={db.events.filter((e) => e.status === 'completed').length} />
        <KpiCard title="Open Complaints" value={db.tickets.filter((t) => t.status !== 'resolved').length} />
        <KpiCard title="Replacements" value={db.bookings.filter((b) => b.status === 'replacement_requested').length} />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h2 className="font-bold text-[#111111] mb-4">Operational Pipeline Snapshot</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#FF6B2C" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
