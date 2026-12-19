import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { emailLoginSchema, phoneOtpRequestSchema, phoneOtpVerifySchema } from '@crewx/shared-validation';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { useManpowerAuth } from '@/providers/auth-provider';
import { Card, CrewxHeader, FormField, PrimaryButton } from '@/components/crewx-ui';

export default function ManpowerLoginScreen() {
  const { enterDemoMode } = useManpowerAuth();
  const [mode, setMode] = useState<'email' | 'otp'>('email');
  const [isSignUp, setIsSignUp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const emailForm = useForm({
    resolver: zodResolver(emailLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const otpForm = useForm({
    resolver: zodResolver(otpSent ? phoneOtpVerifySchema : phoneOtpRequestSchema),
    defaultValues: { phone: '', token: '' },
  });

  const handleEmailAuth = async (vals: { email: string; password: string }) => {
    setFeedback(null);
    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email: vals.email,
        password: vals.password,
        options: { data: { app_role: 'freelancer' } },
      });
      setFeedback(error ? error.message : 'Registered! Complete your crew verification profile next.');
    } else {
      const { error } = await supabase.auth.signInWithPassword(vals);
      if (error) setFeedback(error.message);
    }
  };

  const handleOtpAuth = async (vals: { phone: string; token?: string }) => {
    setFeedback(null);
    const formatted = vals.phone.startsWith('+') ? vals.phone : `+91${vals.phone}`;
    if (!otpSent) {
      const { error } = await supabase.auth.signInWithOtp({
        phone: formatted,
        options: { data: { app_role: 'freelancer' } },
      });
      if (error) setFeedback(error.message);
      else {
        setOtpSent(true);
        setFeedback('OTP sent to your mobile number.');
      }
    } else {
      const { error } = await supabase.auth.verifyOtp({
        phone: formatted,
        token: vals.token ?? '',
        type: 'sms',
      });
      if (error) setFeedback(error.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container}>
          <CrewxHeader subtitle="CREW" />
          <Text style={styles.title}>Find Direct Event Gigs</Text>
          <Text style={styles.subtitle}>For promoters, hostesses & event crew. Zero subscription fees, zero hidden deductions.</Text>

          <View style={styles.modeRow}>
            {(['email', 'otp'] as const).map((m) => (
              <Pressable key={m} onPress={() => setMode(m)} style={[styles.modeTab, mode === m && styles.modeTabActive]}>
                <Text style={[styles.modeTabText, mode === m && { color: '#FFF' }]}>
                  {m === 'email' ? 'Email Login' : 'Phone OTP'}
                </Text>
              </Pressable>
            ))}
          </View>

          {feedback && (
            <View style={styles.alertBox}>
              <Text style={styles.alertText}>{feedback}</Text>
            </View>
          )}

          {mode === 'email' ? (
            <Card>
              <Controller control={emailForm.control} name="email" render={({ field }) => (
                <FormField label="Email" autoCapitalize="none" keyboardType="email-address" placeholder="crew1@crewx.in" value={field.value} onChangeText={field.onChange} error={emailForm.formState.errors.email?.message} />
              )} />
              <Controller control={emailForm.control} name="password" render={({ field }) => (
                <FormField label="Password" secureTextEntry placeholder="Min 8 characters" value={field.value} onChangeText={field.onChange} error={emailForm.formState.errors.password?.message} />
              )} />
              <PrimaryButton
                label={isSignUp ? 'Register as Event Crew' : 'Sign In'}
                variant="orange"
                loading={emailForm.formState.isSubmitting}
                onPress={emailForm.handleSubmit(handleEmailAuth)}
              />
              <Pressable onPress={() => setIsSignUp(!isSignUp)} style={styles.switchBtn}>
                <Text style={styles.switchText}>{isSignUp ? 'Already registered? Sign In' : 'New crew member? Join CREWX Free'}</Text>
              </Pressable>
            </Card>
          ) : (
            <Card>
              <Controller control={otpForm.control} name="phone" render={({ field }) => (
                <FormField label="Mobile Number (+91)" keyboardType="phone-pad" placeholder="9940200001" value={field.value} onChangeText={field.onChange} error={otpForm.formState.errors.phone?.message} />
              )} />
              {otpSent && (
                <Controller control={otpForm.control} name="token" render={({ field }) => (
                  <FormField label="6-Digit OTP" keyboardType="number-pad" placeholder="123456" value={field.value} onChangeText={field.onChange} error={otpForm.formState.errors.token?.message} />
                )} />
              )}
              <PrimaryButton
                label={otpSent ? 'Verify OTP' : 'Send OTP'}
                variant="orange"
                loading={otpForm.formState.isSubmitting}
                onPress={otpForm.handleSubmit(handleOtpAuth)}
              />
            </Card>
          )}

          <Card style={{ backgroundColor: CREWX_COLORS.primary, borderColor: CREWX_COLORS.primary }}>
            <Text style={{ color: CREWX_COLORS.secondary, fontSize: 11, fontWeight: '800', marginBottom: 4 }}>
              DEMO MODE (INSTANT PREVIEW)
            </Text>
            <Text style={{ color: '#D1D5DB', fontSize: 12, marginBottom: 12 }}>
              Explore jobs, bookings, OTP check-in & earnings with Chennai/Bengaluru sample gigs without logging in.
            </Text>
            <PrimaryButton label="Open CREWX Crew Demo" variant="orange" onPress={enterDemoMode} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: CREWX_COLORS.background },
  container: { padding: 20, justifyContent: 'center', flexGrow: 1 },
  title: { fontSize: 24, fontWeight: '900', color: CREWX_COLORS.primary, marginTop: 18 },
  subtitle: { fontSize: 13, color: CREWX_COLORS.textMuted, marginTop: 4, marginBottom: 16 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  modeTab: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#FFF', borderWidth: 1, borderColor: CREWX_COLORS.border, alignItems: 'center' },
  modeTabActive: { backgroundColor: CREWX_COLORS.primary, borderColor: CREWX_COLORS.primary },
  modeTabText: { fontSize: 12, fontWeight: '700', color: CREWX_COLORS.text },
  alertBox: { backgroundColor: CREWX_COLORS.secondarySoft, padding: 12, borderRadius: 12, marginBottom: 12 },
  alertText: { fontSize: 12, fontWeight: '600', color: CREWX_COLORS.primary },
  switchBtn: { marginTop: 14, alignItems: 'center' },
  switchText: { fontSize: 12, fontWeight: '700', color: CREWX_COLORS.secondary },
});
