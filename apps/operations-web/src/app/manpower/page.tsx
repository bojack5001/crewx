'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Search, ShieldCheck, XCircle, Star } from 'lucide-react';
import type { FreelancerProfile, VerificationStatus } from '@crewx/shared-types';
import { getSupabaseClient } from '@/lib/supabase';
import { useOperationsAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, EmptyState, ErrorBanner } from '@/components/ui';

interface WorkerRow extends FreelancerProfile {
  profiles?: { full_name: string; phone: string | null; email: string | null };
}

export default function OperationsManpowerPage() {
  const { can, user } = useOperationsAuth();
  const [workers, setWorkers] = useState<WorkerRow[]>([]);
  const [skillQuery, setSkillQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [minExp, setMinExp] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: wErr } = await supabase
        .from('freelancer_profiles')
        .select('*, profiles(full_name, phone, email)')
        .order('created_at', { ascending: false });
      if (wErr) throw wErr;
      setWorkers((data ?? []) as WorkerRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load manpower directory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  const updateVerification = async (worker: WorkerRow, nextStatus: VerificationStatus) => {
    if (!can('freelancers.verify')) return;
    const supabase = getSupabaseClient();
    await supabase
      .from('freelancer_profiles')
      .update({
        verification_status: nextStatus,
        onboarding_stage: nextStatus === 'verified' ? 'approved' : 'doc_review',
      })
      .eq('id', worker.id);

    await supabase.from('verification_records').insert({
      subject_type: 'freelancer',
      subject_id: worker.id,
      previous_status: worker.verification_status,
      new_status: nextStatus,
      remarks: `Updated by Operations (${user?.email})`,
      reviewed_by: user?.id,
    });

    await supabase.from('notifications').insert({
      user_id: worker.user_id,
      title: `Verification ${nextStatus.replace('_', ' ')}`,
      body: `Your CREWX crew verification status is now "${nextStatus}".`,
      type: 'verification_update',
      reference_type: 'freelancer',
      reference_id: worker.id,
    });

    setToast(`${worker.profiles?.full_name ?? 'Worker'} verification updated to ${nextStatus}.`);
    loadWorkers();
  };

  const filtered = workers.filter((w) => {
    const matchesSkill =
      !skillQuery ||
      w.skills.some((s) => s.toLowerCase().includes(skillQuery.toLowerCase())) ||
      (w.profiles?.full_name ?? '').toLowerCase().includes(skillQuery.toLowerCase());
    const matchesLocation =
      !locationFilter ||
      w.current_location.toLowerCase().includes(locationFilter.toLowerCase()) ||
      w.preferred_locations.some((loc) => loc.toLowerCase().includes(locationFilter.toLowerCase()));
    const matchesExp = w.experience_years >= minExp;
    const matchesStatus = statusFilter === 'all' || w.verification_status === statusFilter;
    return matchesSkill && matchesLocation && matchesExp && matchesStatus;
  });

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadWorkers} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">Manpower Directory & Verification</h1>
        <p className="text-sm text-gray-500">
          Search verified event crew by skill, location, and experience. Payout/commission settings remain restricted to Finance Admin.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            value={skillQuery}
            onChange={(e) => setSkillQuery(e.target.value)}
            placeholder="Skill or name (e.g. Promoter)"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 text-sm"
          />
        </div>
        <input
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          placeholder="Location (e.g. Chennai)"
          className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
        />
        <select
          value={minExp}
          onChange={(e) => setMinExp(Number(e.target.value))}
          className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white"
        >
          <option value={0}>Any experience</option>
          <option value={1}>1+ years</option>
          <option value={2}>2+ years</option>
          <option value={3}>3+ years</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white"
        >
          <option value="all">All verification statuses</option>
          <option value="verified">Verified</option>
          <option value="under_review">Under Review</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs font-medium text-green-800">
          {toast}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="No matching workers" description="Broaden your skill, location, or experience filters." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((w) => (
            <div key={w.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[#111111]">{w.profiles?.full_name || 'Crew Member'}</h3>
                    <p className="text-xs text-gray-500">
                      {w.current_location} · {w.experience_years} yrs exp · {w.completed_assignments_count} events
                    </p>
                  </div>
                  <StatusBadge status={w.verification_status} />
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {w.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="mt-3 text-xs text-gray-600 flex items-center justify-between">
                  <span>Languages: {w.languages.join(', ')}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(w.rating_avg).toFixed(1)}
                  </span>
                </div>
              </div>

              {can('freelancers.verify') && w.verification_status !== 'verified' && (
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2">
                  <button
                    onClick={() => updateVerification(w, 'verified')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Approve Verification
                  </button>
                  <button
                    onClick={() => updateVerification(w, 'rejected')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
