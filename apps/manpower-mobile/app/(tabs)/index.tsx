import React, { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { formatInr } from '@crewx/business-logic';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { DEMO_BOOKINGS, DEMO_JOBS, DEMO_PAYOUTS } from '@/lib/demo-data';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, CrewxHeader, LoadingView, StatusPill } from '@/components/crewx-ui';

export default function ManpowerDashboardScreen() {
  const { user, profile, freelancerProfile, isDemoMode } = useManpowerAuth();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['manpower-dashboard', freelancerProfile?.id, isDemoMode],
    enabled: Boolean(isDemoMode || (freelancerProfile?.id && user?.id)),
    queryFn: async () => {
      if (isDemoMode) {
        return {
          availableJobs: DEMO_JOBS.length,
          appliedJobs: 2,
          upcomingBookings: DEMO_BOOKINGS.filter((b) => b.status !== 'completed').length,
          completedAssignments: DEMO_BOOKINGS.filter((b) => b.status === 'completed').length,
          totalEarnings: DEMO_PAYOUTS.filter((p) => p.status === 'paid').reduce((s, p) => s + p.net_payout_amount, 0),
          pendingPayments: DEMO_PAYOUTS.filter((p) => p.status !== 'paid').reduce((s, p) => s + p.net_payout_amount, 0),
          notifications: [
            { id: 'dn-1', title: 'Demo Mode Active', body: 'Browse 4 sample Chennai & Bengaluru event gigs (zero hidden deductions).' },
            { id: 'dn-2', title: 'New Gig: T. Nagar Smartphone Launch', body: 'Brand Ambassadors · ₹1,800/shift + food & transport.' },
          ],
          ad: { title: 'Zero Subscription Fees for Verified Promoters & Hostesses' },
        };
      }
      const [jobsRes, appsRes, bwRes, payoutsRes, notifRes, adsRes] = await Promise.all([
        supabase.from('event_requirements').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('job_applications').select('id', { count: 'exact', head: true }).eq('freelancer_id', freelancerProfile!.id),
        supabase.from('booking_workers').select('id, status').eq('freelancer_id', freelancerProfile!.id),
        supabase.from('worker_payouts').select('net_payout_amount, status').eq('freelancer_id', freelancerProfile!.id),
        supabase.from('notifications').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(5),
        supabase.from('advertisements').select('*').eq('placement', 'manpower_home').eq('is_active', true).limit(1),
      ]);

      const bw = bwRes.data ?? [];
      const payouts = payoutsRes.data ?? [];
      const totalEarnings = payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.net_payout_amount), 0);
      const pendingPayments = payouts
        .filter((p) => ['pending_verification', 'approved', 'processing'].includes(p.status))
        .reduce((s, p) => s + Number(p.net_payout_amount), 0);

      return {
        availableJobs: jobsRes.count ?? 0,
        appliedJobs: appsRes.count ?? 0,
        upcomingBookings: bw.filter((b) => ['offered', 'accepted', 'checked_in'].includes(b.status)).length,
        completedAssignments: bw.filter((b) => b.status === 'completed').length,
        totalEarnings,
        pendingPayments,
        notifications: notifRes.data ?? [],
        ad: adsRes.data?.[0] ?? null,
      };
    },
  });

  useEffect(() => {
    if (!user?.id) return;
    const ch = supabase
      .channel('manpower-notifs')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => refetch())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user?.id, refetch]);

  if (isLoading || !data) return <LoadingView message="Loading your crew dashboard..." />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        <View style={styles.topRow}>
          <CrewxHeader subtitle="CREW" />
          <StatusPill status={freelancerProfile?.verification_status ?? 'pending'} />
        </View>

        <Text style={styles.welcome}>Hi, {profile?.full_name || 'Crew Member'}</Text>
        <Text style={styles.sub}>
          Profile Completion: {freelancerProfile?.profile_completion_percent ?? 0}% · {freelancerProfile?.current_location}
        </Text>

        {data.ad && (
          <Card style={{ backgroundColor: CREWX_COLORS.primary, borderColor: CREWX_COLORS.primary }}>
            <Text style={{ color: CREWX_COLORS.secondary, fontSize: 10, fontWeight: '800' }}>CREWX ANNOUNCEMENT</Text>
            <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700', marginTop: 4 }}>{data.ad.title}</Text>
          </Card>
        )}

        <View style={styles.grid}>
          <Tile label="Available Jobs" value={data.availableJobs} />
          <Tile label="Applied Jobs" value={data.appliedJobs} />
          <Tile label="Upcoming Shifts" value={data.upcomingBookings} />
          <Tile label="Completed" value={data.completedAssignments} />
          <Tile label="Total Earned" value={formatInr(data.totalEarnings)} />
          <Tile label="Pending Payout" value={formatInr(data.pendingPayments)} />
        </View>

        <Text style={styles.section}>Recent Notifications</Text>
        {data.notifications.map((n) => (
          <Card key={n.id}>
            <Text style={styles.nTitle}>{n.title}</Text>
            <Text style={styles.nBody}>{n.body}</Text>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  welcome: { fontSize: 21, fontWeight: '900', color: CREWX_COLORS.primary },
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  tile: { width: '48%', backgroundColor: '#FFF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: CREWX_COLORS.border },
  tileLabel: { fontSize: 11, fontWeight: '700', color: CREWX_COLORS.textMuted },
  tileVal: { fontSize: 18, fontWeight: '900', color: CREWX_COLORS.primary, marginTop: 4 },
  section: { fontSize: 15, fontWeight: '800', color: CREWX_COLORS.primary, marginBottom: 8 },
  nTitle: { fontSize: 13, fontWeight: '800', color: CREWX_COLORS.primary },
  nBody: { fontSize: 12, color: CREWX_COLORS.textMuted, marginTop: 3 },
});
