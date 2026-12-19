import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { EVENT_CATEGORY_LABELS, type EventCategorySlug, type RecruitmentMode } from '@crewx/shared-types';
import { createEventSchema } from '@crewx/shared-validation';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useClientAuth } from '@/providers/auth-provider';
import { Card, FormField, PrimaryButton } from '@/components/crewx-ui';

interface DraftRequirement {
  job_role: string;
  quantity_required: string;
  working_hours: string;
  worker_payout_per_person: string;
  dress_code: string;
  break_details: string;
  required_skills: string;
  languages_required: string;
  food_provided: boolean;
  transport_provided: boolean;
}

const CATEGORIES = Object.entries(EVENT_CATEGORY_LABELS) as Array<[EventCategorySlug, string]>;

export default function ClientCreateEventScreen() {
  const { clientProfile } = useClientAuth();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState<EventCategorySlug>('corporate_events');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Chennai');
  const [venueName, setVenueName] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [eventDate, setEventDate] = useState(new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [recruitmentMode, setRecruitmentMode] = useState<RecruitmentMode>('crewx_assisted');
  const [requirements, setRequirements] = useState<DraftRequirement[]>([
    {
      job_role: 'Promoters',
      quantity_required: '10',
      working_hours: '8',
      worker_payout_per_person: '1200',
      dress_code: 'Black formal',
      break_details: '45 min lunch',
      required_skills: 'Promoter, Communication',
      languages_required: 'Tamil, English',
      food_provided: true,
      transport_provided: false,
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const addRole = () => {
    setRequirements((prev) => [
      ...prev,
      {
        job_role: 'Hospitality Staff',
        quantity_required: '5',
        working_hours: '8',
        worker_payout_per_person: '1500',
        dress_code: '',
        break_details: '30 min break',
        required_skills: 'Hospitality',
        languages_required: 'English',
        food_provided: true,
        transport_provided: false,
      },
    ]);
  };

  const updateReq = (idx: number, patch: Partial<DraftRequirement>) => {
    setRequirements((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const removeRole = (idx: number) => {
    if (requirements.length === 1) return;
    setRequirements((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitEvent = async () => {
    if (!clientProfile) return;
    setErrorMsg(null);
    const parsed = createEventSchema.safeParse({
      title,
      category_slug: categorySlug,
      description,
      city,
      venue_name: venueName,
      full_address: fullAddress,
      google_maps_url: mapsUrl,
      event_date: eventDate,
      start_time: startTime,
      end_time: endTime,
      recruitment_mode: recruitmentMode,
      requirements: requirements.map((r) => ({
        job_role: r.job_role,
        quantity_required: Number(r.quantity_required),
        working_hours: Number(r.working_hours),
        worker_payout_per_person: Number(r.worker_payout_per_person),
        dress_code: r.dress_code,
        break_details: r.break_details,
        required_skills: r.required_skills.split(',').map((s) => s.trim()).filter(Boolean),
        languages_required: r.languages_required.split(',').map((s) => s.trim()).filter(Boolean),
        food_provided: r.food_provided,
        transport_provided: r.transport_provided,
        recruitment_mode: recruitmentMode,
      })),
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Please check event details');
      return;
    }

    setSubmitting(true);
    try {
      const { data: cat } = await supabase
        .from('event_categories')
        .select('id')
        .eq('slug', parsed.data.category_slug)
        .single();

      const { data: createdEvent, error: evErr } = await supabase
        .from('events')
        .insert({
          client_id: clientProfile.id,
          category_id: cat!.id,
          title: parsed.data.title,
          description: parsed.data.description,
          city: parsed.data.city,
          venue_name: parsed.data.venue_name,
          full_address: parsed.data.full_address,
          google_maps_url: parsed.data.google_maps_url || null,
          event_date: parsed.data.event_date,
          start_time: parsed.data.start_time,
          end_time: parsed.data.end_time,
          recruitment_mode: parsed.data.recruitment_mode,
          status: 'pending_quotation',
        })
        .select()
        .single();

      if (evErr || !createdEvent) throw evErr ?? new Error('Event creation failed');

      await supabase.from('event_requirements').insert(
        parsed.data.requirements.map((req) => ({
          ...req,
          event_id: createdEvent.id,
        }))
      );

      // Generate server-side quotation using admin-configured commission rules
      await supabase.functions.invoke('calculate-quotation', {
        body: { event_id: createdEvent.id },
      });

      router.replace('/(tabs)/events');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Unable to submit event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: CREWX_COLORS.background }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={styles.title}>Create Event & Manpower Request</Text>
        <Text style={styles.sub}>Add multiple crew roles and receive an instant transparent quotation.</Text>

        {errorMsg && (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{errorMsg}</Text>
          </View>
        )}

        <Card>
          <FormField label="Event Name" placeholder="Corporate Annual Day 2026" value={title} onChangeText={setTitle} />
          <Text style={styles.label}>Event Category (16 Categories)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {CATEGORIES.map(([slug, label]) => (
              <Pressable
                key={slug}
                onPress={() => setCategorySlug(slug)}
                style={[styles.chip, categorySlug === slug && styles.chipActive]}
              >
                <Text style={[styles.chipText, categorySlug === slug && { color: '#FFF' }]}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <FormField label="Description" multiline value={description} onChangeText={setDescription} placeholder="Describe event schedule and crew expectations..." />
          <FormField label="City" value={city} onChangeText={setCity} />
          <FormField label="Venue Name" value={venueName} onChangeText={setVenueName} placeholder="Chennai Trade Centre" />
          <FormField label="Full Address" value={fullAddress} onChangeText={setFullAddress} />
          <FormField label="Google Maps URL (Optional)" value={mapsUrl} onChangeText={setMapsUrl} placeholder="https://maps.google.com/?q=..." />
          <FormField label="Event Date (YYYY-MM-DD)" value={eventDate} onChangeText={setEventDate} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><FormField label="Start (HH:MM)" value={startTime} onChangeText={setStartTime} /></View>
            <View style={{ flex: 1 }}><FormField label="End (HH:MM)" value={endTime} onChangeText={setEndTime} /></View>
          </View>

          <Text style={styles.label}>Recruitment Mode</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            {(['direct_selection', 'crewx_assisted'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => setRecruitmentMode(m)}
                style={[styles.chip, recruitmentMode === m && styles.chipActive, { flex: 1, alignItems: 'center' }]}
              >
                <Text style={[styles.chipText, recruitmentMode === m && { color: '#FFF' }]}>
                  {m === 'direct_selection' ? 'Direct Selection' : 'CREWX Assisted'}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={styles.sectionTitle}>Manpower Roles ({requirements.length})</Text>
          <Pressable onPress={addRole}><Text style={{ color: CREWX_COLORS.secondary, fontWeight: '800' }}>+ Add Role</Text></Pressable>
        </View>

        {requirements.map((req, idx) => (
          <Card key={idx}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ fontWeight: '800', color: CREWX_COLORS.primary }}>Role #{idx + 1}</Text>
              {requirements.length > 1 && (
                <Pressable onPress={() => removeRole(idx)}><Text style={{ color: CREWX_COLORS.error, fontSize: 12, fontWeight: '700' }}>Remove</Text></Pressable>
              )}
            </View>
            <FormField label="Job Role" value={req.job_role} onChangeText={(v) => updateReq(idx, { job_role: v })} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><FormField label="Quantity" keyboardType="number-pad" value={req.quantity_required} onChangeText={(v) => updateReq(idx, { quantity_required: v })} /></View>
              <View style={{ flex: 1 }}><FormField label="Hours" keyboardType="number-pad" value={req.working_hours} onChangeText={(v) => updateReq(idx, { working_hours: v })} /></View>
              <View style={{ flex: 1 }}><FormField label="Worker Pay (₹)" keyboardType="number-pad" value={req.worker_payout_per_person} onChangeText={(v) => updateReq(idx, { worker_payout_per_person: v })} /></View>
            </View>
            <FormField label="Required Skills (comma separated)" value={req.required_skills} onChangeText={(v) => updateReq(idx, { required_skills: v })} />
            <FormField label="Dress Code & Breaks" value={req.dress_code} onChangeText={(v) => updateReq(idx, { dress_code: v })} />
          </Card>
        ))}

        <PrimaryButton label="Submit Event & Generate Quotation" variant="orange" loading={submitting} onPress={submitEvent} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: CREWX_COLORS.primary },
  sub: { fontSize: 12, color: CREWX_COLORS.textMuted, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', color: CREWX_COLORS.text, marginBottom: 6 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: CREWX_COLORS.primary },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFF', borderWidth: 1, borderColor: CREWX_COLORS.border, marginRight: 8 },
  chipActive: { backgroundColor: CREWX_COLORS.primary, borderColor: CREWX_COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: CREWX_COLORS.text },
  errBox: { backgroundColor: CREWX_COLORS.errorSoft, padding: 12, borderRadius: 12, marginBottom: 12 },
  errText: { color: CREWX_COLORS.error, fontSize: 12, fontWeight: '600' },
});
