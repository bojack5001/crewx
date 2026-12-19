import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { formatInr } from '@crewx/business-logic';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { DEMO_PAYOUTS } from '@/lib/demo-data';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, EmptyView, LoadingView, StatusPill } from '@/components/crewx-ui';

export default function ManpowerEarningsScreen() {
  const { freelancerProfile, isDemoMode } = useManpowerAuth();

  const { data: payouts, isLoading } = useQuery({
    queryKey: ['manpower-payouts', freelancerProfile?.id, isDemoMode],
    enabled: Boolean(isDemoMode || freelancerProfile?.id),
    queryFn: async () => {
      if (isDemoMode) return DEMO_PAYOUTS;
      const { data } = await supabase
        .from('worker_payouts')
        .select('*, events(title, event_date)')
        .eq('freelancer_id', freelancerProfile!.id)
        .order('created_at', { ascending: false });
      return data ?? [];
    },
  });

  if (isLoading) return <LoadingView message="Loading your earnings..." />;

  const list = payouts ?? [];
  const totalEarned = list.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.net_payout_amount), 0);
  const availableBal = list.filter((p) => p.status === 'approved').reduce((s, p) => s + Number(p.net_payout_amount), 0);
  const pendingAmt = list
    .filter((p) => ['pending_verification', 'processing'].includes(p.status))
    .reduce((s, p) => s + Number(p.net_payout_amount), 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Transparent Earnings</Text>
        <Text style={styles.sub}>100% of your agreed event payout. Zero hidden platform deductions.</Text>

        <View style={styles.grid}>
          <View style={styles.tile}>
            <Text style={styles.tLabel}>Paid to Bank/UPI</Text>
            <Text style={styles.tVal}>{formatInr(totalEarned)}</Text>
          </View>
          <View style={styles.tile}>
            <Text style={styles.tLabel}>Approved Ready</Text>
            <Text style={styles.tVal}>{formatInr(availableBal)}</Text>
          </View>
          <View style={[styles.tile, { width: '100%' }]}>
            <Text style={styles.tLabel}>Pending Verification / Processing</Text>
            <Text style={styles.tVal}>{formatInr(pendingAmt)}</Text>
          </View>
        </View>

        {list.length === 0 ? (
          <EmptyView title="No payouts yet" subtitle="Completed and verified shifts appear here automatically." />
        ) : (
          list.map((p) => (
            <Card key={p.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.ev}>{p.events?.title}</Text>
                <StatusPill status={p.status} />
              </View>
              <Text style={styles.amt}>{formatInr(p.net_payout_amount)}</Text>
              <Text style={styles.meta}>
                Deductions: ₹0.00 · Ref: {p.transaction_reference || 'Awaiting settlement'}
              </Text>
              {p.paid_at && <Text style={styles.meta}>Paid on: {new Date(p.paid_at).toLocaleDateString('en-IN')}</Text>}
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  tile: { width: '48%', backgroundColor: '#FFF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: CREWX_COLORS.border },
  tLabel: { fontSize: 11, fontWeight: '700', color: CREWX_COLORS.textMuted },
  tVal: { fontSize: 18, fontWeight: '900', color: CREWX_COLORS.primary, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ev: { fontSize: 14, fontWeight: '800', color: CREWX_COLORS.primary, flex: 1 },
  amt: { fontSize: 18, fontWeight: '900', color: CREWX_COLORS.success, marginTop: 6 },
  meta: { fontSize: 11, color: CREWX_COLORS.textMuted, marginTop: 2 },
});
