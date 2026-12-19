import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { formatInr } from '@crewx/business-logic';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useClientAuth } from '@/providers/auth-provider';
import { Card, EmptyView, LoadingView, PrimaryButton, StatusPill } from '@/components/crewx-ui';

export default function ClientEventsAndRecruitmentScreen() {
  const { clientProfile } = useClientAuth();
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['client-events-recruitment', clientProfile?.id],
    enabled: Boolean(clientProfile?.id),
    queryFn: async () => {
      const [eventsRes, quotesRes, appsRes] = await Promise.all([
        supabase
          .from('events')
          .select('*, event_categories(name), event_requirements(*)')
          .eq('client_id', clientProfile!.id)
          .order('created_at', { ascending: false }),
        supabase.from('quotations').select('*').eq('client_id', clientProfile!.id),
        supabase
          .from('job_applications')
          .select('*, events!inner(client_id, title), event_requirements(job_role), freelancer_profiles(id, current_location, skills, experience_years, rating_avg)')
          .eq('events.client_id', clientProfile!.id),
      ]);
      return {
        events: eventsRes.data ?? [],
        quotations: quotesRes.data ?? [],
        applications: appsRes.data ?? [],
      };
    },
  });

  const approveQuotation = async (quotationId: string, eventId: string) => {
    setActionMsg(null);
    await supabase
      .from('quotations')
      .update({ status: 'approved', approved_at: new Date().toISOString() })
      .eq('id', quotationId);
    await supabase.from('events').update({ status: 'recruiting' }).eq('id', eventId);
    setActionMsg('Quotation approved! Recruitment is now active.');
    refetch();
  };

  const confirmCandidate = async (app: { id: string; event_id: string; requirement_id: string; freelancer_id: string }) => {
    setActionMsg(null);
    await supabase.from('job_applications').update({ status: 'selected' }).eq('id', app.id);
    const { error } = await supabase.functions.invoke('confirm-booking', {
      body: {
        event_id: app.event_id,
        assignments: [{ requirement_id: app.requirement_id, freelancer_id: app.freelancer_id }],
      },
    });
    setActionMsg(error ? error.message : 'Candidate confirmed and booking offer sent.');
    refetch();
  };

  if (isLoading || !data) return <LoadingView message="Loading events & recruitment..." />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Events, Quotations & Recruitment</Text>
        <Text style={styles.sub}>Review transparent quotations and confirm Direct or CREWX-Assisted candidates.</Text>

        {actionMsg && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>{actionMsg}</Text>
          </View>
        )}

        {data.events.length === 0 ? (
          <EmptyView title="No events yet" subtitle="Tap Post Event to create your first workforce request." />
        ) : (
          data.events.map((ev) => {
            const quote = data.quotations.find((q) => q.event_id === ev.id);
            const evApps = data.applications.filter((a) => a.event_id === ev.id);

            return (
              <Card key={ev.id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.evTitle}>{ev.title}</Text>
                  <StatusPill status={ev.status} />
                </View>
                <Text style={styles.meta}>
                  {ev.event_categories?.name} · {ev.event_date} · Mode: {ev.recruitment_mode.replace('_', ' ')}
                </Text>

                {quote && (
                  <View style={styles.quoteBox}>
                    <Text style={styles.quoteHead}>Transparent Quotation ({quote.quotation_number})</Text>
                    <Text style={styles.quoteLine}>Worker Payouts: {formatInr(quote.worker_payout_total)}</Text>
                    <Text style={styles.quoteLine}>CREWX Platform Fee: {formatInr(quote.platform_fee_amount)}</Text>
                    <Text style={styles.quoteLine}>Taxes: {formatInr(quote.tax_amount)}</Text>
                    <Text style={styles.quoteTotal}>Total Quotation: {formatInr(quote.total_amount)}</Text>
                    {quote.status === 'sent' && (
                      <View style={{ marginTop: 10 }}>
                        <PrimaryButton
                          label="Approve Quotation & Start Recruitment"
                          variant="orange"
                          onPress={() => approveQuotation(quote.id, ev.id)}
                        />
                      </View>
                    )}
                  </View>
                )}

                {evApps.length > 0 && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.subHead}>Candidates ({evApps.length})</Text>
                    {evApps.map((app) => (
                      <View key={app.id} style={styles.candRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.candRole}>{app.event_requirements?.job_role}</Text>
                          <Text style={styles.meta}>
                            {app.freelancer_profiles?.current_location} · {app.freelancer_profiles?.experience_years}y exp · ★ {Number(app.freelancer_profiles?.rating_avg ?? 0).toFixed(1)}
                          </Text>
                        </View>
                        {app.status !== 'selected' ? (
                          <Pressable onPress={() => confirmCandidate(app)} style={styles.selectBtn}>
                            <Text style={styles.selectBtnText}>Confirm</Text>
                          </Pressable>
                        ) : (
                          <StatusPill status="selected" />
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: CREWX_COLORS.primary },
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 14 },
  banner: { backgroundColor: CREWX_COLORS.successSoft, padding: 10, borderRadius: 10, marginBottom: 12 },
  bannerText: { color: CREWX_COLORS.success, fontSize: 12, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  evTitle: { fontSize: 15, fontWeight: '800', color: CREWX_COLORS.primary, flex: 1 },
  meta: { fontSize: 12, color: CREWX_COLORS.textMuted, marginTop: 3 },
  quoteBox: { marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: CREWX_COLORS.background },
  quoteHead: { fontSize: 12, fontWeight: '800', color: CREWX_COLORS.primary, marginBottom: 4 },
  quoteLine: { fontSize: 12, color: CREWX_COLORS.text },
  quoteTotal: { fontSize: 14, fontWeight: '900', color: CREWX_COLORS.secondary, marginTop: 4 },
  subHead: { fontSize: 12, fontWeight: '800', color: CREWX_COLORS.primary, marginBottom: 6 },
  candRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  candRole: { fontSize: 13, fontWeight: '700', color: CREWX_COLORS.primary },
  selectBtn: { backgroundColor: CREWX_COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  selectBtnText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
});
