import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, FormField, PrimaryButton, StatusPill } from '@/components/crewx-ui';

export default function ManpowerProfileScreen() {
  const { user, profile, freelancerProfile, signOut } = useManpowerAuth();
  const [category, setCategory] = useState<'payment_issue' | 'worker_complaint'>('payment_issue');
  const [subject, setSubject] = useState('');
  const [desc, setDesc] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const submitSupport = async () => {
    if (!user || subject.length < 4 || desc.length < 10) {
      setMsg('Enter subject and details (min 10 chars).');
      return;
    }
    const ticketNo = `TKT-${Date.now().toString().slice(-6)}`;
    const { error } = await supabase.from('support_tickets').insert({
      ticket_number: ticketNo,
      created_by: user.id,
      category,
      priority: category === 'payment_issue' ? 'high' : 'medium',
      subject,
      description: desc,
    });
    if (error) setMsg(error.message);
    else {
      setSubject('');
      setDesc('');
      setMsg(`Support ticket ${ticketNo} submitted.`);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Crew Profile & Support</Text>

        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.name}>{profile?.full_name || 'Crew Member'}</Text>
            <StatusPill status={freelancerProfile?.verification_status ?? 'pending'} />
          </View>
          <Text style={styles.meta}>City: {freelancerProfile?.current_location} · ★ {Number(freelancerProfile?.rating_avg ?? 0).toFixed(1)}</Text>
          <Text style={styles.meta}>UPI: {freelancerProfile?.payout_upi_id || 'Bank Linked'}</Text>
          <Text style={styles.meta}>Skills: {(freelancerProfile?.skills ?? []).join(', ')}</Text>
        </Card>

        <Card>
          <Text style={styles.section}>Report Payment Issue / Misconduct / Support</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Payment Issue"
                variant={category === 'payment_issue' ? 'orange' : 'outline'}
                onPress={() => setCategory('payment_issue')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Misconduct / Help"
                variant={category === 'worker_complaint' ? 'orange' : 'outline'}
                onPress={() => setCategory('worker_complaint')}
              />
            </View>
          </View>
          {msg && <Text style={styles.msg}>{msg}</Text>}
          <FormField label="Subject" value={subject} onChangeText={setSubject} placeholder="Brief summary..." />
          <FormField label="Description" multiline value={desc} onChangeText={setDesc} placeholder="Provide event name & details..." />
          <PrimaryButton label="Submit Report" variant="primary" onPress={submitSupport} />
        </Card>

        <PrimaryButton label="Secure Logout" variant="outline" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: CREWX_COLORS.primary, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '800', color: CREWX_COLORS.primary },
  meta: { fontSize: 12, color: CREWX_COLORS.textMuted, marginTop: 4 },
  section: { fontSize: 14, fontWeight: '800', color: CREWX_COLORS.primary, marginBottom: 10 },
  msg: { fontSize: 12, color: CREWX_COLORS.secondary, fontWeight: '700', marginBottom: 8 },
});
