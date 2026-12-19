import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, FormField, LoadingView, PrimaryButton, StatusPill } from '@/components/crewx-ui';

export default function ManpowerAvailabilityScreen() {
  const { freelancerProfile } = useManpowerAuth();
  const [dateInput, setDateInput] = useState(new Date(Date.now() + 86400_000).toISOString().slice(0, 10));
  const [preferredLocs, setPreferredLocs] = useState((freelancerProfile?.preferred_locations ?? ['Chennai']).join(', '));
  const [msg, setMsg] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['manpower-availability', freelancerProfile?.id],
    enabled: Boolean(freelancerProfile?.id),
    queryFn: async () => {
      const [availRes, bookedRes] = await Promise.all([
        supabase.from('worker_availability').select('*').eq('freelancer_id', freelancerProfile!.id).order('available_date', { ascending: true }),
        supabase
          .from('booking_workers')
          .select('id, status, bookings!inner(events(title, event_date, start_time, end_time))')
          .eq('freelancer_id', freelancerProfile!.id)
          .in('status', ['accepted', 'checked_in']),
      ]);
      return { avail: availRes.data ?? [], booked: bookedRes.data ?? [] };
    },
  });

  const setAvailability = async (isAvailable: boolean) => {
    if (!freelancerProfile) return;
    setMsg(null);
    const hasBooking = (data?.booked ?? []).some((b) => {
      const booking = Array.isArray(b.bookings) ? b.bookings[0] : b.bookings;
      const evt = booking && Array.isArray(booking.events) ? booking.events[0] : booking?.events;
      return (evt as { event_date?: string } | undefined)?.event_date === dateInput;
    });
    if (!isAvailable && hasBooking) {
      setMsg('Cannot mark unavailable: you already have a confirmed shift on this date.');
      return;
    }

    await supabase.from('worker_availability').upsert(
      {
        freelancer_id: freelancerProfile.id,
        available_date: dateInput,
        is_available: isAvailable,
        preferred_city: freelancerProfile.current_location,
      },
      { onConflict: 'freelancer_id,available_date' }
    );
    setMsg(`Availability for ${dateInput} saved as ${isAvailable ? 'Available' : 'Unavailable'}.`);
    refetch();
  };

  const savePreferredLocations = async () => {
    if (!freelancerProfile) return;
    const locs = preferredLocs.split(',').map((s) => s.trim()).filter(Boolean);
    await supabase.from('freelancer_profiles').update({ preferred_locations: locs }).eq('id', freelancerProfile.id);
    setMsg('Preferred working cities updated.');
  };

  if (isLoading || !data) return <LoadingView message="Loading availability calendar..." />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Availability Calendar</Text>
        <Text style={styles.sub}>Keep dates updated to prevent double-booking and receive matching shifts.</Text>

        {msg && <Text style={styles.msg}>{msg}</Text>}

        <Card>
          <FormField label="Date (YYYY-MM-DD)" value={dateInput} onChangeText={setDateInput} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><PrimaryButton label="Mark Available" variant="orange" onPress={() => setAvailability(true)} /></View>
            <View style={{ flex: 1 }}><PrimaryButton label="Mark Unavailable" variant="outline" onPress={() => setAvailability(false)} /></View>
          </View>
        </Card>

        <Card>
          <FormField label="Preferred Working Locations" value={preferredLocs} onChangeText={setPreferredLocs} />
          <PrimaryButton label="Update Locations" onPress={savePreferredLocations} />
        </Card>

        <Text style={styles.sec}>Saved Calendar Dates</Text>
        {data.avail.map((a) => (
          <Card key={a.id}>
            <View style={styles.rowBetween}>
              <Text style={styles.dateText}>{a.available_date}</Text>
              <StatusPill status={a.is_available ? 'verified' : 'suspended'} label={a.is_available ? 'Available' : 'Unavailable'} />
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: CREWX_COLORS.primary },
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 12 },
  msg: { color: CREWX_COLORS.secondary, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  sec: { fontSize: 14, fontWeight: '800', color: CREWX_COLORS.primary, marginVertical: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateText: { fontSize: 14, fontWeight: '700', color: CREWX_COLORS.primary },
});
