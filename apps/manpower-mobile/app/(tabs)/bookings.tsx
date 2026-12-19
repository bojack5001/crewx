import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { formatInr } from '@crewx/business-logic';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { DEMO_BOOKINGS } from '@/lib/demo-data';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, EmptyView, FormField, LoadingView, PrimaryButton, StatusPill } from '@/components/crewx-ui';

export default function ManpowerBookingsAttendanceScreen() {
  const { freelancerProfile, isDemoMode } = useManpowerAuth();
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const { data: assignments, isLoading, refetch } = useQuery({
    queryKey: ['manpower-assignments', freelancerProfile?.id, isDemoMode],
    enabled: Boolean(isDemoMode || freelancerProfile?.id),
    queryFn: async () => {
      if (isDemoMode) return DEMO_BOOKINGS;
      const { data } = await supabase
        .from('booking_workers')
        .select('*, bookings!inner(booking_code, events(title, event_date, venue_name)), event_requirements(job_role), attendance_records(status)')
        .eq('freelancer_id', freelancerProfile!.id)
        .order('created_at', { ascending: false });
      return data ?? [];
    },
  });

  const respondOffer = async (bwId: string, accept: boolean) => {
    setMsg(null);
    const { error } = await supabase
      .from('booking_workers')
      .update({
        status: accept ? 'accepted' : 'declined',
        confirmed_at: accept ? new Date().toISOString() : null,
      })
      .eq('id', bwId);
    setMsg(error ? error.message : accept ? 'Booking confirmed!' : 'Offer declined.');
    refetch();
  };

  const handleAttendance = async (bwId: string, action: 'check_in' | 'check_out') => {
    setMsg(null);
    if (isDemoMode) {
      setMsg(action === 'check_in' ? 'Demo Check-In verified!' : 'Demo Check-Out complete!');
      return;
    }
    const { data, error } = await supabase.functions.invoke('attendance-checkin', {
      body: {
        booking_worker_id: bwId,
        otp: otpInputs[bwId] ?? '',
        action,
      },
    });
    if (error || data?.error) {
      setMsg(error?.message || data?.error);
    } else {
      setMsg(action === 'check_in' ? 'Checked in successfully!' : 'Checked out successfully!');
      refetch();
    }
  };

  if (isLoading) return <LoadingView message="Loading your assignments..." />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Bookings & Check-In</Text>
        <Text style={styles.sub}>Confirm offers, view coordinator details, and check in with your OTP.</Text>

        {msg && <Text style={styles.msg}>{msg}</Text>}

        {(assignments ?? []).length === 0 ? (
          <EmptyView title="No assignments yet" subtitle="Apply to open events in the Jobs tab." />
        ) : (
          (assignments ?? []).map((bw) => (
            <Card key={bw.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.role}>{bw.event_requirements?.job_role || 'Event Crew'}</Text>
                <StatusPill status={bw.status} />
              </View>
              <Text style={styles.evName}>{bw.bookings?.events?.title}</Text>
              <Text style={styles.meta}>
                {bw.bookings?.events?.event_date} · Report: {bw.reporting_time || 'TBD'} @ {bw.reporting_location || bw.bookings?.events?.venue_name}
              </Text>
              <Text style={styles.meta}>
                Coordinator: {bw.coordinator_name || 'CREWX Ops'} ({bw.coordinator_phone || 'Assigned shortly'})
              </Text>
              <Text style={styles.pay}>Agreed Payout: {formatInr(bw.agreed_worker_payout)} (100% yours)</Text>

              {bw.status === 'offered' && (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <View style={{ flex: 1 }}><PrimaryButton label="Accept Shift" variant="orange" onPress={() => respondOffer(bw.id, true)} /></View>
                  <View style={{ flex: 1 }}><PrimaryButton label="Decline" variant="outline" onPress={() => respondOffer(bw.id, false)} /></View>
                </View>
              )}

              {bw.status === 'accepted' && (
                <View style={{ marginTop: 12 }}>
                  <FormField
                    label={`Check-In OTP (Your code: ${bw.checkin_otp || '—'})`}
                    keyboardType="number-pad"
                    placeholder="Enter 6-digit OTP"
                    value={otpInputs[bw.id] ?? ''}
                    onChangeText={(v) => setOtpInputs((p) => ({ ...p, [bw.id]: v }))}
                  />
                  <PrimaryButton label="Check In Now" variant="orange" onPress={() => handleAttendance(bw.id, 'check_in')} />
                </View>
              )}

              {bw.status === 'checked_in' && (
                <View style={{ marginTop: 12 }}>
                  <PrimaryButton label="Check Out (Shift Complete)" variant="primary" onPress={() => handleAttendance(bw.id, 'check_out')} />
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
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 12 },
  msg: { color: CREWX_COLORS.secondary, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  role: { fontSize: 15, fontWeight: '800', color: CREWX_COLORS.primary },
  evName: { fontSize: 14, fontWeight: '700', color: CREWX_COLORS.text, marginTop: 4 },
  meta: { fontSize: 12, color: CREWX_COLORS.textMuted, marginTop: 2 },
  pay: { fontSize: 13, fontWeight: '800', color: CREWX_COLORS.success, marginTop: 6 },
});
