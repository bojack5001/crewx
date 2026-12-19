'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import { getSupabaseClient } from '@/lib/supabase';
import { KpiCard, LoadingState, ErrorBanner } from '@/components/ui';

export default function OperationsReportsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState({
    attendanceRate: '0%',
    completionRate: '0%',
    avgRating: '0.0',
    totalTickets: 0,
  });
  const [exportRows, setExportRows] = useState<Array<Record<string, unknown>>>([]);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [attRes, evtRes, revRes, tktRes] = await Promise.all([
        supabase.from('attendance_records').select('id, status, event_id, check_in_at, check_out_at'),
        supabase.from('events').select('id, title, city, event_date, status'),
        supabase.from('reviews').select('rating'),
        supabase.from('support_tickets').select('id', { count: 'exact', head: true }),
      ]);

      const att = attRes.data ?? [];
      const presentCount = att.filter((a) => ['checked_in', 'checked_out', 'verified'].includes(a.status)).length;
      const attRate = att.length ? Math.round((presentCount / att.length) * 100) : 0;

      const evts = evtRes.data ?? [];
      const completedEvts = evts.filter((e) => e.status === 'completed').length;
      const compRate = evts.length ? Math.round((completedEvts / evts.length) * 100) : 0;

      const revs = revRes.data ?? [];
      const avgRating = revs.length
        ? (revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(2)
        : '—';

      setMetrics({
        attendanceRate: `${attRate}%`,
        completionRate: `${compRate}%`,
        avgRating,
        totalTickets: tktRes.count ?? 0,
      });
      setExportRows(evts);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to build operations report');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const exportCsv = () => {
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crewx-operations-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportRows);
    XLSX.utils.book_append_sheet(wb, ws, 'Operations Events');
    XLSX.writeFile(wb, `crewx-operations-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadReports} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Operations Performance Reports</h1>
          <p className="text-sm text-gray-500">
            Attendance, event completion, and operational satisfaction metrics (financials excluded)
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 bg-white text-xs font-semibold hover:bg-gray-50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={exportExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B2C] text-white text-xs font-semibold hover:bg-[#E85A1E]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Worker Attendance Rate" value={metrics.attendanceRate} icon={<Download className="w-5 h-5" />} />
        <KpiCard title="Event Completion Rate" value={metrics.completionRate} icon={<FileSpreadsheet className="w-5 h-5" />} />
        <KpiCard title="Avg Feedback Rating" value={metrics.avgRating} icon={<Download className="w-5 h-5" />} />
        <KpiCard title="Operational Support Tickets" value={metrics.totalTickets} icon={<Download className="w-5 h-5" />} />
      </div>
    </div>
  );
}
