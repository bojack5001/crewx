'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { MapPin, Calendar, AlertCircle } from 'lucide-react';
import type { EventRecord, EventRequirement, EventStatus } from '@crewx/shared-types';
import { getSupabaseClient } from '@/lib/supabase';
import { StatusBadge, LoadingState, EmptyState, ErrorBanner } from '@/components/ui';

interface EventWithReqs extends EventRecord {
  client_profiles?: { company_name: string };
  event_categories?: { name: string };
  event_requirements?: EventRequirement[];
}

export default function OperationsEventsPage() {
  const [events, setEvents] = useState<EventWithReqs[]>([]);
  const [tab, setTab] = useState<'all' | 'upcoming' | 'active' | 'completed' | 'cancelled'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: eErr } = await supabase
        .from('events')
        .select('*, client_profiles(company_name), event_categories(name), event_requirements(*)')
        .order('event_date', { ascending: true });
      if (eErr) throw eErr;
      setEvents((data ?? []) as EventWithReqs[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const updateEventStatus = async (eventId: string, status: EventStatus) => {
    const supabase = getSupabaseClient();
    await supabase.from('events').update({ status }).eq('id', eventId);
    loadEvents();
  };

  const today = new Date().toISOString().slice(0, 10);
  const filtered = events.filter((e) => {
    if (tab === 'upcoming') return e.event_date >= today && e.status !== 'cancelled';
    if (tab === 'active') return ['confirmed', 'recruiting', 'in_progress'].includes(e.status);
    if (tab === 'completed') return e.status === 'completed';
    if (tab === 'cancelled') return e.status === 'cancelled';
    return true;
  });

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadEvents} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Event Management</h1>
          <p className="text-sm text-gray-500">Track requirements, workforce shortages, and deployment stages</p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-gray-200">
          {(['all', 'upcoming', 'active', 'completed', 'cancelled'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                tab === t ? 'bg-[#111111] text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No events in this view" description="Events matching this status filter will appear here." />
      ) : (
        <div className="space-y-4">
          {filtered.map((evt) => {
            const reqs = evt.event_requirements ?? [];
            const totalRequired = reqs.reduce((s, r) => s + r.quantity_required, 0);
            const totalFilled = reqs.reduce((s, r) => s + r.quantity_filled, 0);
            const shortage = Math.max(0, totalRequired - totalFilled);

            return (
              <div key={evt.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-[#111111]">{evt.title}</h3>
                      <StatusBadge status={evt.status} />
                      {evt.is_urgent && <StatusBadge status="critical" label="Urgent" />}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Client: {evt.client_profiles?.company_name} · {evt.event_categories?.name} · Mode:{' '}
                      <span className="font-semibold">{evt.recruitment_mode.replace('_', ' ')}</span>
                    </p>
                    <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#FF6B2C]" />
                        {evt.event_date} ({evt.start_time}–{evt.end_time})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#FF6B2C]" />
                        {evt.venue_name}, {evt.city}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {shortage > 0 && evt.status !== 'completed' && evt.status !== 'cancelled' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Shortage: {shortage} crew
                      </span>
                    )}
                    <select
                      value={evt.status}
                      onChange={(e) => updateEventStatus(evt.id, e.target.value as EventStatus)}
                      className="px-3 py-1.5 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                    >
                      <option value="pending_quotation">Pending Quotation</option>
                      <option value="quotation_sent">Quotation Sent</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="recruiting">Recruiting</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                {reqs.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {reqs.map((r) => (
                      <div key={r.id} className="p-3 rounded-xl bg-[#F7F8FA] border border-gray-200/70">
                        <p className="font-semibold text-xs text-[#111111]">{r.job_role}</p>
                        <p className="text-xs text-gray-600 mt-1">
                          Filled: <strong>{r.quantity_filled}</strong> / {r.quantity_required} · {r.working_hours} hrs
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
