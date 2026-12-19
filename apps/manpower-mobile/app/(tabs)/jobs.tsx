import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { formatInr } from '@crewx/business-logic';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { DEMO_JOBS } from '@/lib/demo-data';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, EmptyView, LoadingView, PrimaryButton, StatusPill } from '@/components/crewx-ui';

export default function ManpowerJobsScreen() {
  const { freelancerProfile, isDemoMode } = useManpowerAuth();
  const [cityFilter, setCityFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [minPay, setMinPay] = useState('');
  const [demoApplied, setDemoApplied] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['manpower-jobs', freelancerProfile?.id, isDemoMode],
    enabled: Boolean(isDemoMode || freelancerProfile?.id),
    queryFn: async () => {
      if (isDemoMode) {
        return { jobs: DEMO_JOBS, applications: [] };
      }
      const [reqsRes, appsRes] = await Promise.all([
        supabase
          .from('event_requirements')
          .select('*, events!inner(id, title, city, venue_name, event_date, start_time, end_time, description, status, event_categories(name), client_profiles(company_name))')
          .eq('status', 'open')
          .in('events.status', ['confirmed', 'recruiting', 'in_progress']),
        supabase.from('job_applications').select('*').eq('freelancer_id', freelancerProfile!.id),
      ]);
      return {
        jobs: reqsRes.data ?? [],
        applications: appsRes.data ?? [],
      };
    },
  });

  const applyForJob = async (requirementId: string, eventId: string) => {
    if (isDemoMode) {
      setDemoApplied((p) => (p.includes(requirementId) ? p : [...p, requirementId]));
      setMsg('Demo application submitted!');
      return;
    }
    if (!freelancerProfile) return;
    setMsg(null);
    const { error } = await supabase.from('job_applications').insert({
      requirement_id: requirementId,
      event_id: eventId,
      freelancer_id: freelancerProfile.id,
      status: 'applied',
    });
    setMsg(error ? error.message : 'Application submitted! Watch status updates in real time.');
    refetch();
  };

  const withdrawApplication = async (applicationId: string) => {
    await supabase.from('job_applications').update({ status: 'withdrawn' }).eq('id', applicationId);
    setMsg('Application withdrawn.');
    refetch();
  };

  if (isLoading || !data) return <LoadingView message="Finding verified event jobs..." />;

  const filtered = data.jobs.filter((j) => {
    const matchCity = !cityFilter || j.events.city.toLowerCase().includes(cityFilter.toLowerCase());
    const matchRole = !roleFilter || j.job_role.toLowerCase().includes(roleFilter.toLowerCase());
    const matchPay = !minPay || Number(j.worker_payout_per_person) >= Number(minPay);
    return matchCity && matchRole && matchPay;
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Find Event Jobs</Text>
        <Text style={styles.sub}>Full payout & shift details shown transparently before applying.</Text>

        <View style={styles.filterBox}>
          <TextInput placeholder="City (e.g. Chennai)" value={cityFilter} onChangeText={setCityFilter} style={styles.fInput} />
          <TextInput placeholder="Role (e.g. Promoter)" value={roleFilter} onChangeText={setRoleFilter} style={styles.fInput} />
          <TextInput placeholder="Min Pay ₹" keyboardType="numeric" value={minPay} onChangeText={setMinPay} style={styles.fInput} />
        </View>

        {msg && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>{msg}</Text>
          </View>
        )}

        {filtered.length === 0 ? (
          <EmptyView title="No matching jobs right now" subtitle="Adjust filters or check back soon for new events." />
        ) : (
          filtered.map((job) => {
            const myApp = isDemoMode
              ? demoApplied.includes(job.id)
                ? { id: `demo-${job.id}`, status: 'applied' }
                : undefined
              : data.applications.find((a) => a.requirement_id === job.id);
            const openSlots = Math.max(0, job.quantity_required - job.quantity_filled);
            return (
              <Card key={job.id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.role}>{job.job_role}</Text>
                  <Text style={styles.pay}>{formatInr(job.worker_payout_per_person)}</Text>
                </View>
                <Text style={styles.evTitle}>{job.events.title} · {job.events.client_profiles?.company_name}</Text>
                <Text style={styles.meta}>
                  {job.events.event_categories?.name} · {job.events.city} ({job.events.venue_name})
                </Text>
                <Text style={styles.meta}>
                  Date: {job.events.event_date} · Shift: {job.events.start_time}–{job.events.end_time} ({job.working_hours} hrs)
                </Text>
                <Text style={styles.meta}>
                  Vacancies: {openSlots} · Food: {job.food_provided ? 'Provided' : 'No'} · Transport: {job.transport_provided ? 'Provided' : 'Self'}
                </Text>

                <View style={{ marginTop: 12 }}>
                  {myApp ? (
                    <View style={styles.rowBetween}>
                      <StatusPill status={myApp.status} />
                      {['applied', 'under_review', 'shortlisted'].includes(myApp.status) && (
                        <PrimaryButton label="Withdraw" variant="outline" onPress={() => withdrawApplication(myApp.id)} />
                      )}
                    </View>
                  ) : (
                    <PrimaryButton label="Apply Now (Free)" variant="orange" onPress={() => applyForJob(job.id, job.event_id)} />
                  )}
                </View>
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
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 12 },
  filterBox: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  fInput: { flex: 1, backgroundColor: '#FFF', borderWidth: 1, borderColor: CREWX_COLORS.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12 },
  banner: { backgroundColor: CREWX_COLORS.secondarySoft, padding: 10, borderRadius: 10, marginBottom: 12 },
  bannerText: { color: CREWX_COLORS.primary, fontSize: 12, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  role: { fontSize: 16, fontWeight: '900', color: CREWX_COLORS.primary },
  pay: { fontSize: 16, fontWeight: '900', color: CREWX_COLORS.success },
  evTitle: { fontSize: 13, fontWeight: '700', color: CREWX_COLORS.text, marginTop: 4 },
  meta: { fontSize: 12, color: CREWX_COLORS.textMuted, marginTop: 3 },
});
