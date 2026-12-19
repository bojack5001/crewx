import React, { useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { formatInr } from '@crewx/business-logic';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useClientAuth } from '@/providers/auth-provider';
import { Card, CrewxHeader, LoadingView, StatusPill } from '@/components/crewx-ui';

export default function ClientDashboardScreen() {
  const { user, clientProfile } = useClientAuth();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['client-dashboard', clientProfile?.id],
    enabled: Boolean(clientProfile?.id && user?.id),
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const [eventsRes, reqsRes, bwRes, payRes, notifRes, adsRes] = await Promise.all([
        supabase.from('events').select('*').eq('client_id', clientProfile!.id).order('created_at', { ascending: false }),
        supabase.from('event_requirements').select('id, status, event_id'),
        supabase.from('booking_workers').select('id, bookings!inner(client_id)').eq('bookings.client_id', clientProfile!.id),
        supabase.from('payments').select('amount_due, amount_paid, status').eq('client_id', clientProfile!.id),
        supabase.from('notifications').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(5),
        supabase.from('advertisements').select('*').eq('placement', 'client_home').eq('is_active', true).limit(1),
      ]);

      const events = eventsRes.data ?? [];
      const pendingPayments = (payRes.data ?? []).reduce(
        (s, p) => s + Math.max(0, Number(p.amount_due) - Number(p.amount_paid)),
        0
      );
      return {
        totalEvents: events.length,
        upcomingEvents: events.filter((e) => e.event_date >= today && e.status !== 'cancelled').length,
        completedEvents: events.filter((e) => e.status === 'completed').length,
        activeRequirements: (reqsRes.data ?? []).filter((r) => r.status === 'open').length,
        workforceBooked: (bwRes.data ?? []).length,
        pendingPayments,
        recentEvents: events.slice(0, 3),
        notifications: notifRes.data ?? [],
        ad: adsRes.data?.[0] ?? null,
      };
    },
  });

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel('client-notifs')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => refetch()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, refetch]);

  if (isLoading || !data) return <LoadingView message="Loading your event dashboard..." />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        <View style={styles.topRow}>
          <CrewxHeader subtitle="CLIENT" />
          <StatusPill status={clientProfile?.verification_status ?? 'pending'} />
        </View>

        <Text style={styles.welcome}>Welcome, {clientProfile?.company_name}</Text>
        <Text style={styles.sub}>{clientProfile?.city} · Transparent direct workforce hiring</Text>

        {data.ad && (
          <Card style={{ backgroundColor: CREWX_COLORS.primary, borderColor: CREWX_COLORS.primary }}>
            <Text style={{ color: CREWX_COLORS.secondary, fontSize: 10, fontWeight: '800' }}>FEATURED</Text>
            <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700', marginTop: 4 }}>{data.ad.title}</Text>
          </Card>
        )}

        <View style={styles.grid}>
          <StatTile label="Total Events" value={data.totalEvents} />
          <StatTile label="Upcoming" value={data.upcomingEvents} />
          <StatTile label="Active Roles" value={data.activeRequirements} />
          <StatTile label="Completed" value={data.completedEvents} />
          <StatTile label="Crew Booked" value={data.workforceBooked} />
          <StatTile label="Pending Due" value={formatInr(data.pendingPayments)} />
        </View>

        <Text style={styles.sectionTitle}>Recent Events</Text>
        {data.recentEvents.map((ev) => (
          <Card key={ev.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.cardTitle}>{ev.title}</Text>
              <StatusPill status={ev.status} />
            </View>
            <Text style={styles.cardSub}>{ev.event_date} · {ev.venue_name}, {ev.city}</Text>
          </Card>
        ))}

        <Text style={styles.sectionTitle}>Notifications</Text>
        {data.notifications.map((n) => (
          <Card key={n.id}>
            <Text style={styles.cardTitle}>{n.title}</Text>
            <Text style={styles.cardSub}>{n.body}</Text>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatTile({ label, value }: { label: string; value: string | number }) {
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
  tile: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: CREWX_COLORS.border,
  },
  tileLabel: { fontSize: 11, fontWeight: '700', color: CREWX_COLORS.textMuted },
  tileVal: { fontSize: 18, fontWeight: '900', color: CREWX_COLORS.primary, marginTop: 4 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: CREWX_COLORS.primary, marginVertical: 10 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: CREWX_COLORS.primary, flex: 1 },
  cardSub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginTop: 4 },
});
