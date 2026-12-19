'use client';

import React, { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import { getSupabaseClient } from '@/lib/supabase';
import { useAdminAuth } from '@/components/auth-provider';

const REPORT_TYPES = [
  { key: 'clients', label: 'Client Report', table: 'client_profiles', sensitive: false },
  { key: 'freelancers', label: 'Freelancer Report', table: 'freelancer_profiles', sensitive: false },
  { key: 'events', label: 'Event Report', table: 'events', sensitive: false },
  { key: 'bookings', label: 'Booking Report', table: 'bookings', sensitive: false },
  { key: 'commissions', label: 'Commission Snapshots Report', table: 'commission_snapshots', sensitive: true },
  { key: 'financial', label: 'Financial Ledger Report', table: 'financial_ledger', sensitive: true },
  { key: 'payouts', label: 'Worker Payouts Report', table: 'worker_payouts', sensitive: true },
  { key: 'attendance', label: 'Attendance Report', table: 'attendance_records', sensitive: false },
] as const;

export default function AdminReportsPage() {
  const { can } = useAdminAuth();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const downloadReport = async (
    item: (typeof REPORT_TYPES)[number],
    format: 'csv' | 'xlsx'
  ) => {
    if (item.sensitive && !can('reports.financial')) {
      setMsg('Access denied: requires financial reporting permission.');
      return;
    }
    setBusyKey(`${item.key}-${format}`);
    setMsg(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.from(item.table).select('*').limit(5000);
      if (error) throw error;
      const rows = data ?? [];
      const ws = XLSX.utils.json_to_sheet(rows);
      const stamp = new Date().toISOString().slice(0, 10);
      if (format === 'csv') {
        const csv = XLSX.utils.sheet_to_csv(ws);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `crewx-${item.key}-${stamp}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, item.label.slice(0, 30));
        XLSX.writeFile(wb, `crewx-${item.key}-${stamp}.xlsx`);
      }
      setMsg(`Exported ${rows.length} rows for ${item.label}.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">Admin Reports & Exports</h1>
        <p className="text-sm text-gray-500">
          Generate live CSV and Excel exports with strict RBAC protection on financial tables
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs font-medium text-[#111111]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_TYPES.map((item) => {
          const locked = item.sensitive && !can('reports.financial');
          return (
            <div key={item.key} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-[#111111]">{item.label}</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Source: <span className="font-mono">{item.table}</span>
                  {item.sensitive && ' · Financial Permission Required'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={locked || busyKey === `${item.key}-csv`}
                  onClick={() => downloadReport(item, 'csv')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold hover:bg-gray-50 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
                <button
                  disabled={locked || busyKey === `${item.key}-xlsx`}
                  onClick={() => downloadReport(item, 'xlsx')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#111111] text-white text-xs font-semibold hover:bg-black/90 disabled:opacity-40"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Excel
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
