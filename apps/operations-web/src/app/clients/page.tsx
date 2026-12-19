'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Flag, ShieldCheck, ArrowUpRight, Search, FileText } from 'lucide-react';
import type { ClientProfile, VerificationStatus } from '@crewx/shared-types';
import { getSupabaseClient } from '@/lib/supabase';
import { useOperationsAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, EmptyState, ErrorBanner } from '@/components/ui';

export default function OperationsClientsPage() {
  const { can, user } = useOperationsAuth();
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [docsByClient, setDocsByClient] = useState<Record<string, Array<{ id: string; document_type: string; storage_path: string; file_name: string }>>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const [{ data: clientRows, error: cErr }, { data: docRows }] = await Promise.all([
        supabase.from('client_profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('company_documents').select('id, client_id, document_type, storage_path, file_name'),
      ]);
      if (cErr) throw cErr;
      setClients((clientRows ?? []) as ClientProfile[]);

      const grouped: Record<string, Array<{ id: string; document_type: string; storage_path: string; file_name: string }>> = {};
      for (const doc of docRows ?? []) {
        grouped[doc.client_id] = grouped[doc.client_id] ?? [];
        grouped[doc.client_id].push(doc);
      }
      setDocsByClient(grouped);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load clients');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const handleVerify = async (client: ClientProfile, newStatus: VerificationStatus) => {
    if (!can('clients.verify')) return;
    const supabase = getSupabaseClient();
    await supabase.from('client_profiles').update({ verification_status: newStatus }).eq('id', client.id);
    await supabase.from('verification_records').insert({
      subject_type: 'client',
      subject_id: client.id,
      previous_status: client.verification_status,
      new_status: newStatus,
      remarks: `Updated by Operations (${user?.email})`,
      reviewed_by: user?.id,
    });
    setActionMsg(`Client "${client.company_name}" updated to ${newStatus}.`);
    loadClients();
  };

  const handleFlag = async (client: ClientProfile) => {
    if (!can('clients.flag')) return;
    const supabase = getSupabaseClient();
    const nextFlag = !client.is_flagged;
    await supabase
      .from('client_profiles')
      .update({
        is_flagged: nextFlag,
        flag_reason: nextFlag ? 'Flagged by Operations for compliance review' : null,
      })
      .eq('id', client.id);
    setActionMsg(`${client.company_name} ${nextFlag ? 'flagged' : 'unflagged'}.`);
    loadClients();
  };

  const handleEscalate = async (client: ClientProfile) => {
    const supabase = getSupabaseClient();
    await supabase.from('verification_records').insert({
      subject_type: 'client',
      subject_id: client.id,
      previous_status: client.verification_status,
      new_status: 'under_review',
      remarks: 'Escalated to Admin for verification sign-off',
      escalated_to_admin: true,
      reviewed_by: user?.id,
    });
    setActionMsg(`Verification decision for "${client.company_name}" escalated to Admin.`);
  };

  const openDocument = async (path: string) => {
    const supabase = getSupabaseClient();
    const { data, error: fnErr } = await supabase.functions.invoke('get-signed-url', {
      body: { bucket: 'company-documents', path },
    });
    if (fnErr || !data?.signed_url) {
      setActionMsg('Unable to generate signed URL for document.');
      return;
    }
    window.open(data.signed_url, '_blank', 'noopener,noreferrer');
  };

  const filtered = clients.filter(
    (c) =>
      c.company_name.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase()) ||
      c.contact_person.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadClients} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">Client Management</h1>
          <p className="text-sm text-gray-500">Review company profiles, documents, and compliance flags</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, city, contact..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]"
          />
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs font-medium text-green-800">
          {actionMsg}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="No clients found" description="Try adjusting your search query." />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500 bg-gray-50/70">
                <th className="py-3.5 px-4">Company</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">City / GSTIN</th>
                <th className="py-3.5 px-4">Docs</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filtered.map((client) => {
                const docs = docsByClient[client.id] ?? [];
                return (
                  <tr key={client.id} className="hover:bg-gray-50/60">
                    <td className="py-4 px-4">
                      <p className="font-semibold text-[#111111]">{client.company_name}</p>
                      <p className="text-xs text-gray-500">{client.company_type || 'Organisation'}</p>
                      {client.is_flagged && (
                        <span className="inline-block mt-1 text-[11px] font-semibold text-red-600">
                          Flagged for review
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-medium">{client.contact_person}</p>
                      <p className="text-xs text-gray-500">{client.contact_phone}</p>
                    </td>
                    <td className="py-4 px-4">
                      <p>{client.city}</p>
                      <p className="text-xs text-gray-500">{client.gstin || 'No GSTIN'}</p>
                    </td>
                    <td className="py-4 px-4">
                      {docs.length === 0 ? (
                        <span className="text-xs text-gray-400">None uploaded</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {docs.map((d) => (
                            <button
                              key={d.id}
                              onClick={() => openDocument(d.storage_path)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-medium"
                            >
                              <FileText className="w-3 h-3" />
                              {d.document_type}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <StatusBadge status={client.verification_status} />
                    </td>
                    <td className="py-4 px-4 text-right space-x-2 whitespace-nowrap">
                      {can('clients.verify') && client.verification_status !== 'verified' && (
                        <button
                          onClick={() => handleVerify(client, 'verified')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verify
                        </button>
                      )}
                      {can('clients.flag') && (
                        <button
                          onClick={() => handleFlag(client)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 text-amber-800 text-xs font-semibold hover:bg-amber-50"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          {client.is_flagged ? 'Unflag' : 'Flag'}
                        </button>
                      )}
                      <button
                        onClick={() => handleEscalate(client)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-100"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        Escalate
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
