'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { UserCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabase';
import { useOperationsAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, EmptyState, ErrorBanner } from '@/components/ui';

interface ApplicationRow {
  id: string;
  requirement_id: string;
  event_id: string;
  freelancer_id: string;
  status: string;
  cover_note: string | null;
  events?: { title: string; event_date: string; recruitment_mode: string };
  event_requirements?: { job_role: string; worker_payout_per_person: number };
  freelancer_profiles?: {
    id: string;
    current_location: string;
    skills: string[];
    rating_avg: number;
    verification_status: string;
    profiles?: { full_name: string };
  };
}

export default function OperationsRecruitmentPage() {
  const { user, can } = useOperationsAuth();
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadRecruitment = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: aErr } = await supabase
        .from('job_applications')
        .select(
          '*, events(title, event_date, recruitment_mode), event_requirements(job_role, worker_payout_per_person), freelancer_profiles(id, current_location, skills, rating_avg, verification_status, profiles(full_name))'
        )
        .order('created_at', { ascending: false });
      if (aErr) throw aErr;
      setApplications((data ?? []) as ApplicationRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load recruitment queue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecruitment();
  }, [loadRecruitment]);

  const updateAppStatus = async (app: ApplicationRow, status: string) => {
    if (!can('recruitment.manage')) return;
    const supabase = getSupabaseClient();

    await supabase
      .from('job_applications')
      .update({ status, reviewed_by: user?.id, reviewed_at: new Date().toISOString() })
      .eq('id', app.id);

    if (status === 'shortlisted' && user?.id) {
      await supabase.from('shortlists').upsert(
        {
          requirement_id: app.requirement_id,
          event_id: app.event_id,
          freelancer_id: app.freelancer_id,
          shortlisted_by: user.id,
          notes: 'Shortlisted via Operations Recruitment Desk',
        },
        { onConflict: 'requirement_id,freelancer_id' }
      );
    }

    if (status === 'selected') {
      const { error: fnErr } = await supabase.functions.invoke('confirm-booking', {
        body: {
          event_id: app.event_id,
          assignments: [
            {
              requirement_id: app.requirement_id,
              freelancer_id: app.freelancer_id,
            },
          ],
        },
      });
      if (fnErr) {
        setFeedback(`Selection updated, booking invoke warning: ${fnErr.message}`);
      } else {
        setFeedback('Worker selected and booking offer dispatched via confirm-booking.');
      }
    } else {
      setFeedback(`Application status updated to "${status}".`);
    }

    loadRecruitment();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadRecruitment} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">Recruitment Pipeline</h1>
        <p className="text-sm text-gray-500">
          Review applications, shortlist verified crew, and confirm assignments by recruitment mode
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs font-medium text-green-800">
          {feedback}
        </div>
      )}

      {applications.length === 0 ? (
        <EmptyState title="No pending applications" description="Worker applications will appear here in real time." />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500 bg-gray-50">
                <th className="py-3.5 px-4">Applicant</th>
                <th className="py-3.5 px-4">Event & Role</th>
                <th className="py-3.5 px-4">Mode</th>
                <th className="py-3.5 px-4">Skills</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Workflow Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50/70">
                  <td className="py-4 px-4">
                    <p className="font-semibold text-[#111111]">
                      {app.freelancer_profiles?.profiles?.full_name || 'Freelancer'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {app.freelancer_profiles?.current_location} · ★{' '}
                      {Number(app.freelancer_profiles?.rating_avg ?? 0).toFixed(1)}
                    </p>
                  </td>
                  <td className="py-4 px-4">
                    <p className="font-medium">{app.events?.title}</p>
                    <p className="text-xs text-gray-500">
                      {app.event_requirements?.job_role} · {app.events?.event_date}
                    </p>
                  </td>
                  <td className="py-4 px-4 text-xs capitalize">
                    {app.events?.recruitment_mode?.replace('_', ' ')}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex flex-wrap gap-1">
                      {(app.freelancer_profiles?.skills ?? []).slice(0, 3).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded bg-gray-100 text-xs">
                          {s}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="py-4 px-4 text-right space-x-2 whitespace-nowrap">
                    {app.status !== 'shortlisted' && app.status !== 'selected' && (
                      <button
                        onClick={() => updateAppStatus(app, 'shortlisted')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FF6B2C] text-white text-xs font-semibold hover:bg-[#E85A1E]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Shortlist
                      </button>
                    )}
                    {app.status !== 'selected' && (
                      <button
                        onClick={() => updateAppStatus(app, 'selected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Select & Book
                      </button>
                    )}
                    {app.status !== 'rejected' && app.status !== 'selected' && (
                      <button
                        onClick={() => updateAppStatus(app, 'rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-100"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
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
