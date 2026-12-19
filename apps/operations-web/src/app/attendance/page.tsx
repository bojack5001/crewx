'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import type { AttendanceStatus } from '@crewx/shared-types';
import { getSupabaseClient } from '@/lib/supabase';
import { useOperationsAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, EmptyState, ErrorBanner } from '@/components/ui';

interface AttendanceRow {
  id: string;
  booking_worker_id: string;
  booking_id: string;
  event_id: string;
  status: AttendanceStatus;
  check_in_at: string | null;
  check_out_at: string | null;
  discrepancy_notes: string | null;
  events?: { title: string; event_date: string };
  freelancer_profiles?: { profiles?: { full_name: string; phone: string | null } };
  booking_workers?: { replacement_requested: boolean; checkin_otp: string | null };
}

export default function OperationsAttendancePage() {
  const { user, can } = useOperationsAuth();
  const [records, setRecords] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: err } = await supabase
        .from('attendance_records')
        .select(
          '*, events(title, event_date), freelancer_profiles(profiles(full_name, phone)), booking_workers(replacement_requested, checkin_otp)'
        )
        .order('created_at', { ascending: false });
      if (err) throw err;
      setRecords((data ?? []) as AttendanceRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const markStatus = async (row: AttendanceRow, nextStatus: AttendanceStatus) => {
    if (!can('attendance.verify')) return;
    const supabase = getSupabaseClient();
    const now = new Date().toISOString();

    await supabase
      .from('attendance_records')
      .update({
        status: nextStatus,
        verified_by: user?.id,
        verified_at: now,
        check_in_at: row.check_in_at ?? (nextStatus === 'checked_in' || nextStatus === 'verified' ? now : null),
        check_out_at: row.check_out_at ?? (nextStatus === 'verified' ? now : null),
      })
      .eq('id', row.id);

    if (nextStatus === 'verified') {
      await supabase
        .from('booking_workers')
        .update({ status: 'completed' })
        .eq('id', row.booking_worker_id);
    }

    setMsg(`Attendance updated to "${nextStatus}".`);
    loadAttendance();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadAttendance} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Attendance & Deployment Monitor</h1>
          <p className="text-sm text-gray-500">
            Verify check-ins, check-outs, late arrivals, absences, and replacement requests
          </p>
        </div>
        <button
          onClick={loadAttendance}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#111111] text-white text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Sync
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs font-medium text-green-800">
          {msg}
        </div>
      )}

      {records.length === 0 ? (
        <EmptyState title="No attendance records yet" description="Confirmed bookings automatically generate attendance logs." />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500 bg-gray-50">
                <th className="py-3.5 px-4">Worker</th>
                <th className="py-3.5 px-4">Event</th>
                <th className="py-3.5 px-4">OTP</th>
                <th className="py-3.5 px-4">Check-in / Out</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Ops Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="py-4 px-4">
                    <p className="font-semibold text-[#111111]">
                      {r.freelancer_profiles?.profiles?.full_name || 'Crew Member'}
                    </p>
                    <p className="text-xs text-gray-500">{r.freelancer_profiles?.profiles?.phone}</p>
                    {r.booking_workers?.replacement_requested && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-red-50 text-red-700 text-[11px] font-semibold">
                        Replacement Requested
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <p className="font-medium">{r.events?.title}</p>
                    <p className="text-xs text-gray-500">{r.events?.event_date}</p>
                  </td>
                  <td className="py-4 px-4 font-mono text-xs">{r.booking_workers?.checkin_otp || '—'}</td>
                  <td className="py-4 px-4 text-xs text-gray-600">
                    <div>In: {r.check_in_at ? new Date(r.check_in_at).toLocaleTimeString('en-IN') : 'Pending'}</div>
                    <div>Out: {r.check_out_at ? new Date(r.check_out_at).toLocaleTimeString('en-IN') : 'Pending'}</div>
                  </td>
                  <td className="py-4 px-4">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="py-4 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => markStatus(r, 'verified')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      Verify
                    </button>
                    <button
                      onClick={() => markStatus(r, 'late')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 text-amber-800 text-xs font-semibold hover:bg-amber-50"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Late
                    </button>
                    <button
                      onClick={() => markStatus(r, 'absent')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Absent
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
