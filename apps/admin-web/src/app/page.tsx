'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Building2,
  UserCheck,
  ShieldCheck,
  Calendar,
  Activity,
  CheckCircle2,
  BookmarkCheck,
  IndianRupee,
  Wallet,
  TrendingUp,
  Clock,
  RotateCcw,
  Percent,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { formatInr } from '@crewx/business-logic';
import { getSupabaseClient } from '@/lib/supabase';
import { KpiCard, LoadingState, ErrorBanner } from '@/components/ui';

const PIE_COLORS = ['#111111', '#FF6B2C', '#16A34A', '#F59E0B', '#2563EB', '#6B7280'];

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kpis, setKpis] = useState({
    totalUsers: 0,
    totalClients: 0,
    totalFreelancers: 0,
    verifiedWorkers: 0,
    totalEvents: 0,
    activeEvents: 0,
    completedEvents: 0,
    totalBookings: 0,
    totalClientTransactions: 0,
    totalWorkerPayouts: 0,
    grossPlatformRevenue: 0,
    pendingPayouts: 0,
    pendingRefunds: 0,
    totalCommission: 0,
  });
  const [categoryData, setCategoryData] = useState<Array<{ name: string; count: number }>>([]);
  const [payoutData, setPayoutData] = useState<Array<{ status: string; amount: number }>>([]);
  const [monthlySeries, setMonthlySeries] = useState<
    Array<{ month: string; revenue: number; commission: number; bookings: number }>
  >([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [
        usersRes,
        clientsRes,
        flRes,
        verifiedRes,
        eventsRes,
        bookingsRes,
        paymentsRes,
        payoutsRes,
        refundsRes,
        snapshotsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('client_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('freelancer_profiles').select('id', { count: 'exact', head: true }),
        supabase
          .from('freelancer_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('verification_status', 'verified'),
        supabase.from('events').select('id, status, event_date, event_categories(name)'),
        supabase.from('bookings').select('id, status, created_at'),
        supabase.from('payments').select('amount_paid, status'),
        supabase.from('worker_payouts').select('net_payout_amount, status'),
        supabase.from('refunds').select('amount, status'),
        supabase.from('commission_snapshots').select('crewx_commission_amount, client_grand_total, locked_at'),
      ]);

      const events = (eventsRes.data ?? []) as unknown as Array<{
        id: string;
        status: string;
        event_date: string;
        event_categories?: { name: string } | null;
      }>;
      const bookings = bookingsRes.data ?? [];
      const payments = paymentsRes.data ?? [];
      const payouts = payoutsRes.data ?? [];
      const refunds = refundsRes.data ?? [];
      const snapshots = snapshotsRes.data ?? [];

      const totalClientTransactions = payments.reduce((s, p) => s + Number(p.amount_paid), 0);
      const totalWorkerPayouts = payouts
        .filter((p) => p.status === 'paid')
        .reduce((s, p) => s + Number(p.net_payout_amount), 0);
      const pendingPayouts = payouts
        .filter((p) => ['pending_verification', 'approved', 'processing'].includes(p.status))
        .reduce((s, p) => s + Number(p.net_payout_amount), 0);
      const pendingRefunds = refunds
        .filter((r) => r.status === 'pending' || r.status === 'processing')
        .reduce((s, r) => s + Number(r.amount), 0);
      const totalCommission = snapshots.reduce((s, sn) => s + Number(sn.crewx_commission_amount), 0);
      const grossPlatformRevenue = snapshots.reduce((s, sn) => s + Number(sn.client_grand_total), 0);

      setKpis({
        totalUsers: usersRes.count ?? 0,
        totalClients: clientsRes.count ?? 0,
        totalFreelancers: flRes.count ?? 0,
        verifiedWorkers: verifiedRes.count ?? 0,
        totalEvents: events.length,
        activeEvents: events.filter((e) => ['confirmed', 'recruiting', 'in_progress'].includes(e.status)).length,
        completedEvents: events.filter((e) => e.status === 'completed').length,
        totalBookings: bookings.length,
        totalClientTransactions,
        totalWorkerPayouts,
        grossPlatformRevenue,
        pendingPayouts,
        pendingRefunds,
        totalCommission,
      });

      const catMap = new Map<string, number>();
      for (const ev of events) {
        const name = ev.event_categories?.name ?? 'Other';
        catMap.set(name, (catMap.get(name) ?? 0) + 1);
      }
      setCategoryData(Array.from(catMap.entries()).map(([name, count]) => ({ name, count })));

      const payoutMap = new Map<string, number>();
      for (const p of payouts) {
        payoutMap.set(p.status, (payoutMap.get(p.status) ?? 0) + Number(p.net_payout_amount));
      }
      setPayoutData(Array.from(payoutMap.entries()).map(([status, amount]) => ({ status, amount })));

      const monthMap = new Map<string, { revenue: number; commission: number; bookings: number }>();
      for (const sn of snapshots) {
        const m = sn.locked_at.slice(0, 7);
        const cur = monthMap.get(m) ?? { revenue: 0, commission: 0, bookings: 0 };
        cur.revenue += Number(sn.client_grand_total);
        cur.commission += Number(sn.crewx_commission_amount);
        monthMap.set(m, cur);
      }
      for (const b of bookings) {
        const m = b.created_at.slice(0, 7);
        const cur = monthMap.get(m) ?? { revenue: 0, commission: 0, bookings: 0 };
        cur.bookings += 1;
        monthMap.set(m, cur);
      }
      setMonthlySeries(
        Array.from(monthMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, v]) => ({ month, ...v }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load Admin dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadDashboard} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Executive Dashboard</h1>
          <p className="text-sm text-gray-500">Real-time platform metrics, commissions, and payout health</p>
        </div>
        <button
          onClick={loadDashboard}
          className="px-4 py-2 rounded-xl bg-[#111111] text-white text-xs font-semibold"
        >
          Refresh Metrics
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Users" value={kpis.totalUsers} icon={<Users className="w-5 h-5" />} />
        <KpiCard title="Total Clients" value={kpis.totalClients} icon={<Building2 className="w-5 h-5" />} />
        <KpiCard title="Total Freelancers" value={kpis.totalFreelancers} icon={<UserCheck className="w-5 h-5" />} />
        <KpiCard title="Verified Workers" value={kpis.verifiedWorkers} icon={<ShieldCheck className="w-5 h-5" />} />
        <KpiCard title="Total Events" value={kpis.totalEvents} icon={<Calendar className="w-5 h-5" />} />
        <KpiCard title="Active Events" value={kpis.activeEvents} icon={<Activity className="w-5 h-5" />} />
        <KpiCard title="Completed Events" value={kpis.completedEvents} icon={<CheckCircle2 className="w-5 h-5" />} />
        <KpiCard title="Total Bookings" value={kpis.totalBookings} icon={<BookmarkCheck className="w-5 h-5" />} />
        <KpiCard title="Client Collections" value={formatInr(kpis.totalClientTransactions)} icon={<IndianRupee className="w-5 h-5" />} />
        <KpiCard title="Worker Payouts Settled" value={formatInr(kpis.totalWorkerPayouts)} icon={<Wallet className="w-5 h-5" />} />
        <KpiCard title="Gross Booking Value" value={formatInr(kpis.grossPlatformRevenue)} icon={<TrendingUp className="w-5 h-5" />} />
        <KpiCard title="Platform Commission" value={formatInr(kpis.totalCommission)} icon={<Percent className="w-5 h-5" />} />
        <KpiCard title="Pending Payouts" value={formatInr(kpis.pendingPayouts)} icon={<Clock className="w-5 h-5" />} />
        <KpiCard title="Pending Refunds" value={formatInr(kpis.pendingRefunds)} icon={<RotateCcw className="w-5 h-5" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#111111] mb-4">Monthly Revenue & Commission (INR)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#111111" fill="#11111122" name="Gross Booking Value" />
                <Area type="monotone" dataKey="commission" stroke="#FF6B2C" fill="#FF6B2C33" name="CREWX Commission" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#111111] mb-4">Events by Category</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                  {categoryData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm lg:col-span-2">
          <h2 className="text-base font-bold text-[#111111] mb-4">Payout Performance Breakdown (INR)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={payoutData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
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
