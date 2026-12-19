import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useClientAuth } from '@/providers/auth-provider';
import { Card, FormField, PrimaryButton, StatusPill } from '@/components/crewx-ui';

export default function ClientAccountScreen() {
  const { user, clientProfile, signOut } = useClientAuth();
  const [subject, setSubject] = useState('');
  const [desc, setDesc] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const submitTicket = async () => {
    if (!user || subject.length < 4 || desc.length < 10) {
      setMsg('Enter a clear subject and description (min 10 chars).');
      return;
    }
    const ticketNo = `TKT-${Date.now().toString().slice(-6)}`;
    const { error } = await supabase.from('support_tickets').insert({
      ticket_number: ticketNo,
      created_by: user.id,
      category: 'client_complaint',
      priority: 'medium',
      subject,
      description: desc,
    });
    if (error) setMsg(error.message);
    else {
      setSubject('');
      setDesc('');
      setMsg(`Support ticket ${ticketNo} created.`);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Account & Support</Text>
        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.company}>{clientProfile?.company_name}</Text>
            <StatusPill status={clientProfile?.verification_status ?? 'pending'} />
          </View>
          <Text style={styles.meta}>Contact: {clientProfile?.contact_person} · {clientProfile?.contact_phone}</Text>
          <Text style={styles.meta}>Plan Tier: {clientProfile?.subscription_tier?.toUpperCase()}</Text>
        </Card>

        <Card>
          <Text style={styles.section}>In-App Support & Help Centre</Text>
          {msg && <Text style={styles.msg}>{msg}</Text>}
          <FormField label="Subject" placeholder="Need coordinator callback..." value={subject} onChangeText={setSubject} />
          <FormField label="Description" multiline placeholder="Explain how CREWX Operations can help..." value={desc} onChangeText={setDesc} />
          <PrimaryButton label="Submit Support Ticket" variant="orange" onPress={submitTicket} />
        </Card>

        <PrimaryButton label="Secure Logout" variant="primary" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: CREWX_COLORS.primary, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  company: { fontSize: 16, fontWeight: '800', color: CREWX_COLORS.primary },
  meta: { fontSize: 12, color: CREWX_COLORS.textMuted, marginTop: 4 },
  section: { fontSize: 14, fontWeight: '800', color: CREWX_COLORS.primary, marginBottom: 10 },
  msg: { fontSize: 12, color: CREWX_COLORS.secondary, fontWeight: '700', marginBottom: 8 },
});
