import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { clientProfileSchema } from '@crewx/shared-validation';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { useClientAuth } from '@/providers/auth-provider';
import { Card, CrewxHeader, FormField, PrimaryButton } from '@/components/crewx-ui';

type OnboardingForm = z.infer<typeof clientProfileSchema>;

export default function ClientOnboardingScreen() {
  const { user, refresh, signOut } = useClientAuth();
  const [docName, setDocName] = useState<string | null>(null);
  const [docUri, setDocUri] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<OnboardingForm>({
    resolver: zodResolver(clientProfileSchema),
    defaultValues: {
      company_name: '',
      company_type: 'Corporate',
      gstin: '',
      billing_address: '',
      city: 'Chennai',
      state: 'Tamil Nadu',
      contact_person: '',
      contact_phone: '',
      contact_email: user?.email ?? '',
      terms_accepted: true,
    },
  });

  const pickDocument = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
    if (!res.canceled && res.assets[0]) {
      setDocName(res.assets[0].name);
      setDocUri(res.assets[0].uri);
    }
  };

  const onSubmit = async (vals: OnboardingForm) => {
    if (!user) return;
    setMsg(null);
    await supabase
      .from('profiles')
      .update({ full_name: vals.contact_person, phone: vals.contact_phone, city: vals.city, terms_accepted_at: new Date().toISOString() })
      .eq('id', user.id);

    const { data: created, error } = await supabase
      .from('client_profiles')
      .insert({
        user_id: user.id,
        company_name: vals.company_name,
        company_type: vals.company_type || null,
        gstin: vals.gstin || null,
        billing_address: vals.billing_address,
        city: vals.city,
        state: vals.state,
        contact_person: vals.contact_person,
        contact_phone: vals.contact_phone,
        contact_email: vals.contact_email || null,
        verification_status: docUri ? 'pending' : 'not_submitted',
      })
      .select()
      .single();

    if (error) {
      setMsg(error.message);
      return;
    }

    if (docUri && docName && created) {
      const storagePath = `${user.id}/${Date.now()}-${docName}`;
      const blob = await (await fetch(docUri)).blob();
      await supabase.storage.from('company-documents').upload(storagePath, blob);
      await supabase.from('company_documents').insert({
        client_id: created.id,
        document_type: 'gst_certificate',
        storage_path: storagePath,
        file_name: docName,
      });
    }

    await refresh();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <CrewxHeader subtitle="ONBOARDING" />
        <Text style={styles.title}>Company Setup & Verification</Text>
        <Text style={styles.sub}>Complete your organiser profile to submit event staffing requests.</Text>

        {msg && <Text style={styles.err}>{msg}</Text>}

        <Card>
          <Controller control={control} name="company_name" render={({ field }) => (
            <FormField label="Company / Agency Name" value={field.value} onChangeText={field.onChange} error={errors.company_name?.message} />
          )} />
          <Controller control={control} name="company_type" render={({ field }) => (
            <FormField label="Organisation Type" placeholder="Corporate / Event Agency / Brand" value={field.value} onChangeText={field.onChange} />
          )} />
          <Controller control={control} name="gstin" render={({ field }) => (
            <FormField label="GSTIN (Optional)" autoCapitalize="characters" placeholder="33AAACC1234D1Z5" value={field.value} onChangeText={field.onChange} error={errors.gstin?.message} />
          )} />
          <Controller control={control} name="billing_address" render={({ field }) => (
            <FormField label="Billing Address" value={field.value} onChangeText={field.onChange} error={errors.billing_address?.message} />
          )} />
          <Controller control={control} name="city" render={({ field }) => (
            <FormField label="City" value={field.value} onChangeText={field.onChange} error={errors.city?.message} />
          )} />
          <Controller control={control} name="state" render={({ field }) => (
            <FormField label="State" value={field.value} onChangeText={field.onChange} error={errors.state?.message} />
          )} />
          <Controller control={control} name="contact_person" render={({ field }) => (
            <FormField label="Contact Person" value={field.value} onChangeText={field.onChange} error={errors.contact_person?.message} />
          )} />
          <Controller control={control} name="contact_phone" render={({ field }) => (
            <FormField label="Contact Phone" keyboardType="phone-pad" value={field.value} onChangeText={field.onChange} error={errors.contact_phone?.message} />
          )} />

          <View style={{ marginBottom: 14 }}>
            <PrimaryButton
              label={docName ? `Document: ${docName}` : 'Upload Verification Document (GST / PAN)'}
              variant="outline"
              onPress={pickDocument}
            />
          </View>

          <PrimaryButton label="Save Company Profile" variant="orange" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />
          <View style={{ marginTop: 10 }}>
            <PrimaryButton label="Sign Out" variant="outline" onPress={signOut} />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900', color: CREWX_COLORS.primary, marginTop: 16 },
  sub: { fontSize: 13, color: CREWX_COLORS.textMuted, marginBottom: 16 },
  err: { color: CREWX_COLORS.error, fontSize: 12, marginBottom: 10 },
});
