import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { freelancerProfileSchema } from '@crewx/shared-validation';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, CrewxHeader, FormField, PrimaryButton } from '@/components/crewx-ui';

export default function ManpowerOnboardingScreen() {
  const { user, refresh, signOut } = useManpowerAuth();
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('2000-06-15');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Chennai');
  const [languages, setLanguages] = useState('Tamil, English');
  const [skills, setSkills] = useState('Promoter, Hospitality');
  const [expYears, setExpYears] = useState('1');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [upiId, setUpiId] = useState('');
  const [docName, setDocName] = useState<string | null>(null);
  const [docUri, setDocUri] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const pickIdDoc = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
    if (!res.canceled && res.assets[0]) {
      setDocName(res.assets[0].name);
      setDocUri(res.assets[0].uri);
    }
  };

  const onSave = async () => {
    if (!user) return;
    setErrorMsg(null);
    const parsed = freelancerProfileSchema.safeParse({
      full_name: fullName,
      date_of_birth: dob,
      phone,
      email: user.email ?? '',
      current_location: city,
      preferred_locations: [city],
      languages: languages.split(',').map((s) => s.trim()).filter(Boolean),
      experience_years: Number(expYears),
      skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
      emergency_contact_name: emergencyName,
      emergency_contact_phone: emergencyPhone,
      payout_account_holder: accountHolder,
      payout_upi_id: upiId,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Check your details');
      return;
    }

    setSubmitting(true);
    try {
      await supabase
        .from('profiles')
        .update({ full_name: parsed.data.full_name, phone: parsed.data.phone, city: parsed.data.current_location, terms_accepted_at: new Date().toISOString() })
        .eq('id', user.id);

      const { data: created, error } = await supabase
        .from('freelancer_profiles')
        .insert({
          user_id: user.id,
          date_of_birth: parsed.data.date_of_birth,
          current_location: parsed.data.current_location,
          preferred_locations: parsed.data.preferred_locations,
          languages: parsed.data.languages,
          experience_years: parsed.data.experience_years,
          skills: parsed.data.skills,
          emergency_contact_name: parsed.data.emergency_contact_name,
          emergency_contact_phone: parsed.data.emergency_contact_phone,
          payout_account_holder: parsed.data.payout_account_holder,
          payout_upi_id: parsed.data.payout_upi_id || null,
          verification_status: docUri ? 'pending' : 'not_submitted',
          onboarding_stage: docUri ? 'doc_review' : 'profile_pending',
          profile_completion_percent: docUri ? 95 : 80,
        })
        .select()
        .single();

      if (error) throw error;

      if (docUri && docName && created) {
        const path = `${user.id}/${Date.now()}-${docName}`;
        const blob = await (await fetch(docUri)).blob();
        await supabase.storage.from('freelancer-documents').upload(path, blob);
        await supabase.from('freelancer_documents').insert({
          freelancer_id: created.id,
          document_type: 'aadhaar_front',
          storage_path: path,
          file_name: docName,
        });
      }

      await refresh();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Unable to save profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <CrewxHeader subtitle="VERIFICATION" />
        <Text style={styles.title}>Crew Profile & Verification</Text>
        <Text style={styles.sub}>Sensitive identity documents are stored securely in private buckets.</Text>

        {errorMsg && <Text style={styles.err}>{errorMsg}</Text>}

        <Card>
          <FormField label="Full Name" value={fullName} onChangeText={setFullName} />
          <FormField label="Date of Birth (YYYY-MM-DD)" value={dob} onChangeText={setDob} />
          <FormField label="Phone Number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
          <FormField label="Current City" value={city} onChangeText={setCity} />
          <FormField label="Languages (comma separated)" value={languages} onChangeText={setLanguages} />
          <FormField label="Skills (comma separated)" value={skills} onChangeText={setSkills} />
          <FormField label="Experience (Years)" keyboardType="numeric" value={expYears} onChangeText={setExpYears} />
          <FormField label="Emergency Contact Name" value={emergencyName} onChangeText={setEmergencyName} />
          <FormField label="Emergency Contact Phone" keyboardType="phone-pad" value={emergencyPhone} onChangeText={setEmergencyPhone} />
          <FormField label="Payout Account Holder Name" value={accountHolder} onChangeText={setAccountHolder} />
          <FormField label="UPI ID (e.g. name@okicici)" autoCapitalize="none" value={upiId} onChangeText={setUpiId} />

          <View style={{ marginBottom: 14 }}>
            <PrimaryButton
              label={docName ? `ID Uploaded: ${docName}` : 'Upload Government ID (Private Bucket)'}
              variant="outline"
              onPress={pickIdDoc}
            />
          </View>

          <PrimaryButton label="Submit Crew Profile" variant="orange" loading={submitting} onPress={onSave} />
          <View style={{ marginTop: 10 }}>
            <PrimaryButton label="Sign Out" variant="outline" onPress={signOut} />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900', color: CREWX_COLORS.primary, marginTop: 14 },
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 14 },
  err: { color: CREWX_COLORS.error, fontSize: 12, fontWeight: '700', marginBottom: 10 },
});
