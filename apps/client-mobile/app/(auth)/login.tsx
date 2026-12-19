import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { emailLoginSchema, phoneOtpRequestSchema, phoneOtpVerifySchema } from '@crewx/shared-validation';
import { CREWX_COLORS } from '@crewx/shared-ui';
import { supabase } from '@/lib/supabase';
import { Card, CrewxHeader, FormField, PrimaryButton } from '@/components/crewx-ui';

export default function ClientLoginScreen() {
  const [mode, setMode] = useState<'email' | 'otp' | 'forgot'>('email');
  const [isSignUp, setIsSignUp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const emailForm = useForm({
    resolver: zodResolver(emailLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const otpForm = useForm({
    resolver: zodResolver(otpSent ? phoneOtpVerifySchema : phoneOtpRequestSchema),
    defaultValues: { phone: '', token: '' },
  });

  const [forgotEmail, setForgotEmail] = useState('');

  const handleEmailAuth = async (vals: { email: string; password: string }) => {
    setFeedback(null);
    if (isSignUp) {
      if (!termsAccepted) {
        setFeedback('Please accept Terms & Privacy Policy before registering.');
        return;
      }
      const { error } = await supabase.auth.signUp({
        email: vals.email,
        password: vals.password,
        options: { data: { app_role: 'client' } },
      });
      setFeedback(error ? error.message : 'Account created! Complete your company profile next.');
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
        options: { data: { app_role: 'client' } },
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

  const handleForgotPassword = async () => {
    setFeedback(null);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail);
    setFeedback(error ? error.message : 'Password reset instructions sent to your email.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.headerBox}>
            <CrewxHeader subtitle="CLIENT" />
            <Text style={styles.title}>Book Verified Event Crew</Text>
            <Text style={styles.subtitle}>Direct transparent workforce hiring without broker chains.</Text>
          </View>

          <View style={styles.modeRow}>
            {(['email', 'otp', 'forgot'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  setMode(m);
                  setFeedback(null);
                }}
                style={[styles.modeTab, mode === m && styles.modeTabActive]}
              >
                <Text style={[styles.modeTabText, mode === m && styles.modeTabTextActive]}>
                  {m === 'email' ? 'Email' : m === 'otp' ? 'Phone OTP' : 'Reset'}
                </Text>
              </Pressable>
            ))}
          </View>

          {feedback && (
            <View style={styles.alertBox}>
              <Text style={styles.alertText}>{feedback}</Text>
            </View>
          )}

          {mode === 'email' && (
            <Card>
              <Controller
                control={emailForm.control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <FormField
                    label="Work Email"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="events@company.in"
                    value={value}
                    onChangeText={onChange}
                    error={emailForm.formState.errors.email?.message}
                  />
                )}
              />
              <Controller
                control={emailForm.control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <FormField
                    label="Password"
                    secureTextEntry
                    placeholder="Min 8 characters"
                    value={value}
                    onChangeText={onChange}
                    error={emailForm.formState.errors.password?.message}
                  />
                )}
              />

              {isSignUp && (
                <Pressable onPress={() => setTermsAccepted(!termsAccepted)} style={styles.checkRow}>
                  <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]} />
                  <Text style={styles.checkLabel}>I accept CREWX Terms of Service & Privacy Policy</Text>
                </Pressable>
              )}

              <PrimaryButton
                label={isSignUp ? 'Create Client Account' : 'Sign In'}
                variant="orange"
                loading={emailForm.formState.isSubmitting}
                onPress={emailForm.handleSubmit(handleEmailAuth)}
              />

              <Pressable onPress={() => setIsSignUp(!isSignUp)} style={styles.switchBtn}>
                <Text style={styles.switchText}>
                  {isSignUp ? 'Already have a CREWX account? Sign In' : 'New organiser? Register Client Account'}
                </Text>
              </Pressable>
            </Card>
          )}

          {mode === 'otp' && (
            <Card>
              <Controller
                control={otpForm.control}
                name="phone"
                render={({ field: { onChange, value } }) => (
                  <FormField
                    label="Mobile Number (+91)"
                    keyboardType="phone-pad"
                    placeholder="9840100001"
                    value={value}
                    onChangeText={onChange}
                    error={otpForm.formState.errors.phone?.message}
                  />
                )}
              />
              {otpSent && (
                <Controller
                  control={otpForm.control}
                  name="token"
                  render={({ field: { onChange, value } }) => (
                    <FormField
                      label="6-Digit OTP"
                      keyboardType="number-pad"
                      placeholder="123456"
                      value={value}
                      onChangeText={onChange}
                      error={otpForm.formState.errors.token?.message}
                    />
                  )}
                />
              )}
              <PrimaryButton
                label={otpSent ? 'Verify OTP & Sign In' : 'Send OTP'}
                variant="orange"
                loading={otpForm.formState.isSubmitting}
                onPress={otpForm.handleSubmit(handleOtpAuth)}
              />
            </Card>
          )}

          {mode === 'forgot' && (
            <Card>
              <FormField
                label="Registered Email"
                autoCapitalize="none"
                placeholder="events@company.in"
                value={forgotEmail}
                onChangeText={setForgotEmail}
              />
              <PrimaryButton label="Send Reset Link" onPress={handleForgotPassword} />
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: CREWX_COLORS.background },
  container: { padding: 20, justifyContent: 'center', flexGrow: 1 },
  headerBox: { marginBottom: 24 },
  title: { fontSize: 24, fontWeight: '900', color: CREWX_COLORS.primary, marginTop: 18 },
  subtitle: { fontSize: 13, color: CREWX_COLORS.textMuted, marginTop: 4 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: CREWX_COLORS.border,
    alignItems: 'center',
  },
  modeTabActive: { backgroundColor: CREWX_COLORS.primary, borderColor: CREWX_COLORS.primary },
  modeTabText: { fontSize: 12, fontWeight: '700', color: CREWX_COLORS.text },
  modeTabTextActive: { color: '#FFF' },
  alertBox: { backgroundColor: CREWX_COLORS.secondarySoft, padding: 12, borderRadius: 12, marginBottom: 12 },
  alertText: { fontSize: 12, fontWeight: '600', color: CREWX_COLORS.primary },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: CREWX_COLORS.primary },
  checkboxChecked: { backgroundColor: CREWX_COLORS.secondary, borderColor: CREWX_COLORS.secondary },
  checkLabel: { fontSize: 12, color: CREWX_COLORS.text, flex: 1 },
  switchBtn: { marginTop: 14, alignItems: 'center' },
  switchText: { fontSize: 12, fontWeight: '700', color: CREWX_COLORS.secondary },
});
