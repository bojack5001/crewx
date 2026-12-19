'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  Users,
  ShieldCheck,
  Calendar,
  Clock,
  ClipboardList,
  Briefcase,
  FileText,
  CheckCircle2,
  AlertTriangle,
  LifeBuoy,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { getSupabaseClient } from '@/lib/supabase';
import { KpiCard, LoadingState, ErrorBanner } from '@/components/ui';

interface OverviewStats {
  totalClients: number;
  totalManpower: number;
  verifiedManpower: number;
  activeEvents: number;
  upcomingEvents: number;
  recruitmentRequests: number;
  openVacancies: number;
  applicationsCount: number;
  confirmedBookings: number;
  completedAssignments: number;
  pendingAttendance: number;
  openSupportIssues: number;
}

export default function OperationsOverviewPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [chartData, setChartData] = useState<Array<{ name: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const today = new Date().toISOString().slice(0, 10);

      const [
        clientsRes,
        manpowerRes,
        verifiedRes,
        eventsRes,
        reqsRes,
        appsRes,
        bookingsRes,
        completedBwRes,
        pendingAttRes,
        ticketsRes,
      ] = await Promise.all([
        supabase.from('client_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('freelancer_profiles').select('id', { count: 'exact', head: true }),
        supabase
          .from('freelancer_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('verification_status', 'verified'),
        supabase.from('events').select('id, status, event_date'),
        supabase.from('event_requirements').select('id, quantity_required, quantity_filled, status'),
        supabase.from('job_applications').select('id', { count: 'exact', head: true }),
        supabase
          .from('bookings')
          .select('id', { count: 'exact', head: true })
          .in('status', ['confirmed', 'in_progress']),
        supabase
          .from('booking_workers')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'completed'),
        supabase
          .from('attendance_records')
          .select('id', { count: 'exact', head: true })
          .in('status', ['scheduled', 'checked_in', 'checked_out', 'discrepancy']),
        supabase
          .from('support_tickets')
          .select('id', { count: 'exact', head: true })
          .in('status', ['open', 'in_progress', 'escalated']),
      ]);

      const events = eventsRes.data ?? [];
      const reqs = reqsRes.data ?? [];
      const openVacancies = reqs
        .filter((r) => r.status === 'open' || r.status === 'shortlisting')
        .reduce((acc, r) => acc + Math.max(0, r.quantity_required - r.quantity_filled), 0);

      const nextStats: OverviewStats = {
        totalClients: clientsRes.count ?? 0,
        totalManpower: manpowerRes.count ?? 0,
        verifiedManpower: verifiedRes.count ?? 0,
        activeEvents: events.filter((e) => ['recruiting', 'in_progress', 'confirmed'].includes(e.status)).length,
        upcomingEvents: events.filter((e) => e.event_date >= today && e.status !== 'cancelled').length,
        recruitmentRequests: reqs.length,
        openVacancies,
        applicationsCount: appsRes.count ?? 0,
        confirmedBookings: bookingsRes.count ?? 0,
        completedAssignments: completedBwRes.count ?? 0,
        pendingAttendance: pendingAttRes.count ?? 0,
        openSupportIssues: ticketsRes.count ?? 0,
      };

      setStats(nextStats);
      setChartData([
        { name: 'Requests', count: nextStats.recruitmentRequests },
        { name: 'Open Roles', count: nextStats.openVacancies },
        { name: 'Applications', count: nextStats.applicationsCount },
        { name: 'Bookings', count: nextStats.confirmedBookings },
        { name: 'Completed', count: nextStats.completedAssignments },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load operations overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (loading) return <LoadingState />;
  if (error || !stats) return <ErrorBanner message={error ?? 'Error loading data'} onRetry={fetchOverview} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Operations Overview</h1>
          <p className="text-sm text-gray-500">Live workforce deployment and recruitment pipeline</p>
        </div>
        <button
          onClick={fetchOverview}
          className="px-4 py-2 rounded-xl bg-[#111111] text-white text-xs font-semibold hover:bg-black/90"
        >
          Refresh Metrics
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Clients" value={stats.totalClients} icon={<Building2 className="w-5 h-5" />} />
        <KpiCard title="Registered Manpower" value={stats.totalManpower} icon={<Users className="w-5 h-5" />} />
        <KpiCard title="Verified Manpower" value={stats.verifiedManpower} icon={<ShieldCheck className="w-5 h-5" />} />
        <KpiCard title="Active Events" value={stats.activeEvents} icon={<Calendar className="w-5 h-5" />} />
        <KpiCard title="Upcoming Events" value={stats.upcomingEvents} icon={<Clock className="w-5 h-5" />} />
        <KpiCard title="Recruitment Requests" value={stats.recruitmentRequests} icon={<ClipboardList className="w-5 h-5" />} />
        <KpiCard title="Open Vacancies" value={stats.openVacancies} icon={<Briefcase className="w-5 h-5" />} />
        <KpiCard title="Applications" value={stats.applicationsCount} icon={<FileText className="w-5 h-5" />} />
        <KpiCard title="Confirmed Bookings" value={stats.confirmedBookings} icon={<CheckCircle2 className="w-5 h-5" />} />
        <KpiCard title="Completed Assignments" value={stats.completedAssignments} icon={<CheckCircle2 className="w-5 h-5" />} />
        <KpiCard title="Pending Attendance" value={stats.pendingAttendance} icon={<AlertTriangle className="w-5 h-5" />} />
        <KpiCard title="Open Support Issues" value={stats.openSupportIssues} icon={<LifeBuoy className="w-5 h-5" />} />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#111111] mb-4">Recruitment Funnel Snapshot</h2>
        <div className="h-72 w-full">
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
