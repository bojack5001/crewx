import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { CREWX_COLORS, formatStatusLabel, getStatusBadgeTone } from '@crewx/shared-ui';

export function CrewxHeader({ subtitle = 'CREW' }: { subtitle?: string }) {
  return (
    <View style={styles.brandRow}>
      <View style={styles.logoMark}>
        <Text style={styles.logoLetter}>C</Text>
      </View>
      <View>
        <View style={styles.brandTitleRow}>
          <Text style={styles.brandName}>CREWX</Text>
          <View style={styles.brandPill}>
            <Text style={styles.brandPillText}>{subtitle}</Text>
          </View>
        </View>
        <Text style={styles.tagline}>EVERY EVENT. EVERY CREW.</Text>
      </View>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'orange' | 'outline';
}) {
  const bgStyle =
    variant === 'orange'
      ? styles.btnOrange
      : variant === 'outline'
        ? styles.btnOutline
        : styles.btnPrimary;
  const textStyle = variant === 'outline' ? styles.btnTextDark : styles.btnTextLight;

  return (
    <Pressable onPress={onPress} disabled={loading} style={[styles.btn, bgStyle, loading && { opacity: 0.6 }]}>
      {loading ? <ActivityIndicator color={variant === 'outline' ? CREWX_COLORS.primary : '#FFF'} /> : <Text style={textStyle}>{label}</Text>}
    </Pressable>
  );
}

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const tone = getStatusBadgeTone(status);
  const bgMap: Record<string, string> = {
    success: CREWX_COLORS.successSoft,
    warning: CREWX_COLORS.warningSoft,
    error: CREWX_COLORS.errorSoft,
    brand: CREWX_COLORS.secondarySoft,
    info: CREWX_COLORS.infoSoft,
    neutral: '#F3F4F6',
  };
  const fgMap: Record<string, string> = {
    success: CREWX_COLORS.success,
    warning: '#B45309',
    error: CREWX_COLORS.error,
    brand: CREWX_COLORS.secondary,
    info: CREWX_COLORS.info,
    neutral: CREWX_COLORS.textMuted,
  };
  return (
    <View style={[styles.pill, { backgroundColor: bgMap[tone] }]}>
      <Text style={[styles.pillText, { color: fgMap[tone] }]}>{label ?? formatStatusLabel(status)}</Text>
    </View>
  );
}

export function FormField({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor="#9CA3AF"
        style={[styles.input, error ? { borderColor: CREWX_COLORS.error } : null]}
        {...props}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

export function LoadingView({ message = 'Loading CREWX Crew...' }: { message?: string }) {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={CREWX_COLORS.secondary} />
      <Text style={styles.mutedText}>{message}</Text>
    </View>
  );
}

export function EmptyView({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.mutedText}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: CREWX_COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: { color: '#FFF', fontWeight: '900', fontSize: 20 },
  brandTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandName: { fontSize: 18, fontWeight: '900', color: CREWX_COLORS.primary, letterSpacing: -0.5 },
  brandPill: { backgroundColor: CREWX_COLORS.primary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  brandPillText: { color: CREWX_COLORS.secondary, fontSize: 10, fontWeight: '800' },
  tagline: { fontSize: 9, color: CREWX_COLORS.textMuted, letterSpacing: 1.4, marginTop: 1 },
  card: {
    backgroundColor: CREWX_COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: CREWX_COLORS.border,
    marginBottom: 12,
  },
  btn: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: CREWX_COLORS.primary },
  btnOrange: { backgroundColor: CREWX_COLORS.secondary },
  btnOutline: { backgroundColor: '#FFF', borderWidth: 1, borderColor: CREWX_COLORS.border },
  btnTextLight: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  btnTextDark: { color: CREWX_COLORS.primary, fontWeight: '700', fontSize: 14 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: CREWX_COLORS.text, marginBottom: 6 },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: CREWX_COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: CREWX_COLORS.text,
  },
  errorText: { fontSize: 11, color: CREWX_COLORS.error, marginTop: 4 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  mutedText: { fontSize: 13, color: CREWX_COLORS.textMuted, textAlign: 'center' },
  emptyBox: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: CREWX_COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: CREWX_COLORS.primary },
});
