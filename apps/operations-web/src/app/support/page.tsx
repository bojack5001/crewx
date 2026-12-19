'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import type { SupportTicket, SupportTicketStatus } from '@crewx/shared-types';
import { getSupabaseClient } from '@/lib/supabase';
import { useOperationsAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, EmptyState, ErrorBanner } from '@/components/ui';

export default function OperationsSupportPage() {
  const { user, can } = useOperationsAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolutionText, setResolutionText] = useState<Record<string, string>>({});

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: tErr } = await supabase
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false });
      if (tErr) throw tErr;
      setTickets((data ?? []) as SupportTicket[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const updateTicket = async (
    ticketId: string,
    updates: Partial<SupportTicket> & { status: SupportTicketStatus }
  ) => {
    if (!can('support.manage')) return;
    const supabase = getSupabaseClient();
    await supabase
      .from('support_tickets')
      .update({
        ...updates,
        assigned_to: user?.id,
      })
      .eq('id', ticketId);
    loadTickets();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadTickets} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">Support & Incident Desk</h1>
        <p className="text-sm text-gray-500">
          Handle client/worker complaints, booking disputes, incidents, and escalate to Admin
        </p>
      </div>

      {tickets.length === 0 ? (
        <EmptyState title="No support tickets" description="All tickets have been cleared." />
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF6B2C]">{t.ticket_number}</span>
                    <StatusBadge status={t.priority} />
                    <StatusBadge status={t.status} />
                    {t.escalated_to_admin && <StatusBadge status="escalated" label="Escalated to Admin" />}
                  </div>
                  <h3 className="font-bold text-[#111111] mt-1">{t.subject}</h3>
                  <p className="text-sm text-gray-600 mt-1">{t.description}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {t.status !== 'resolved' && (
                    <button
                      onClick={() =>
                        updateTicket(t.id, {
                          status: 'resolved',
                          resolution_notes: resolutionText[t.id] || 'Resolved by Operations Desk',
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Resolve
                    </button>
                  )}
                  {!t.escalated_to_admin && (
                    <button
                      onClick={() =>
                        updateTicket(t.id, {
                          status: 'escalated',
                          escalated_to_admin: true,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Escalate to Admin
                    </button>
                  )}
                </div>
              </div>

              {t.status !== 'resolved' && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <input
                    value={resolutionText[t.id] ?? ''}
                    onChange={(e) =>
                      setResolutionText((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                    placeholder="Add resolution notes before marking resolved..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
