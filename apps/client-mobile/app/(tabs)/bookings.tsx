import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useClientAuth } from '@/providers/auth-provider';
import { Card, EmptyView, LoadingView, PrimaryButton, StatusPill } from '@/components/crewx-ui';

export default function ClientBookingsScreen() {
  const { clientProfile } = useClientAuth();
  const [msg, setMsg] = useState<string | null>(null);

  const { data: bookings, isLoading, refetch } = useQuery({
    queryKey: ['client-bookings', clientProfile?.id],
    enabled: Boolean(clientProfile?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, events(title, event_date, venue_name), booking_workers(id, status, agreed_worker_payout, replacement_requested, event_requirements(job_role))')
        .eq('client_id', clientProfile!.id)
        .order('created_at', { ascending: false });
      return data ?? [];
    },
  });

  const requestReplacement = async (bwId: string) => {
    await supabase
      .from('booking_workers')
      .update({ replacement_requested: true, replacement_reason: 'Requested by client via mobile app' })
      .eq('id', bwId);
    setMsg('Replacement request sent to CREWX Operations.');
    refetch();
  };

  const cancelBooking = async (bookingId: string) => {
    await supabase
      .from('bookings')
      .update({ status: 'cancelled', cancellation_reason: 'Cancelled by client' })
      .eq('id', bookingId);
    setMsg('Booking cancelled according to cancellation policy.');
    refetch();
  };

  if (isLoading) return <LoadingView message="Loading bookings..." />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Bookings & Crew Attendance</Text>
        <Text style={styles.sub}>Track assigned workers, attendance status, and request replacements.</Text>
        {msg && <Text style={styles.msg}>{msg}</Text>}

        {(bookings ?? []).length === 0 ? (
          <EmptyView title="No confirmed bookings yet" subtitle="Approve a quotation and confirm crew to view bookings." />
        ) : (
          (bookings ?? []).map((b) => (
            <Card key={b.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.code}>{b.booking_code}</Text>
                <StatusPill status={b.status} />
              </View>
              <Text style={styles.evName}>{b.events?.title}</Text>
              <Text style={styles.meta}>{b.events?.event_date} · {b.events?.venue_name}</Text>

              {(b.booking_workers ?? []).map((bw: { id: string; status: string; replacement_requested: boolean; event_requirements?: { job_role: string } }) => (
                <View key={bw.id} style={styles.workerRow}>
                  <View>
                    <Text style={{ fontWeight: '700', fontSize: 13 }}>{bw.event_requirements?.job_role || 'Crew'}</Text>
                    <StatusPill status={bw.status} />
                  </View>
                  {!bw.replacement_requested && bw.status !== 'completed' && (
                    <PrimaryButton label="Replace" variant="outline" onPress={() => requestReplacement(bw.id)} />
                  )}
                </View>
              ))}

              {b.status === 'confirmed' && (
                <View style={{ marginTop: 10 }}>
                  <PrimaryButton label="Cancel Booking" variant="outline" onPress={() => cancelBooking(b.id)} />
                </View>
              )}
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: CREWX_COLORS.primary },
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 14 },
  msg: { color: CREWX_COLORS.success, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 12, fontWeight: '800', color: CREWX_COLORS.secondary },
  evName: { fontSize: 15, fontWeight: '800', color: CREWX_COLORS.primary, marginTop: 4 },
  meta: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 8 },
  workerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
});
