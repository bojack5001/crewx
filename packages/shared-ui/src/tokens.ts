export const CREWX_BRAND = {
  name: 'CREWX',
  tagline: 'EVERY EVENT. EVERY CREW.',
  description:
    'Independent event workforce marketplace directly connecting event organisers with verified freelance event professionals.',
} as const;

export const CREWX_COLORS = {
  primary: '#111111',
  secondary: '#FF6B2C',
  secondaryHover: '#E85A1E',
  secondarySoft: '#FFF2EC',
  background: '#F7F8FA',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  text: '#222222',
  textMuted: '#6B7280',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
} as const;

export const CREWX_RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'brand';

export function getStatusBadgeTone(status: string): BadgeTone {
  switch (status) {
    case 'verified':
    case 'confirmed':
    case 'approved':
    case 'paid':
    case 'completed':
    case 'selected':
    case 'accepted':
    case 'resolved':
    case 'active':
      return 'success';
    case 'pending':
    case 'pending_verification':
    case 'pending_quotation':
    case 'under_review':
    case 'shortlisted':
    case 'processing':
    case 'partial_paid':
    case 'offered':
    case 'in_progress':
    case 'late':
      return 'warning';
    case 'rejected':
    case 'suspended':
    case 'failed':
    case 'cancelled':
    case 'disputed':
    case 'absent':
    case 'no_show':
    case 'critical':
      return 'error';
    case 'recruiting':
    case 'quotation_sent':
    case 'applied':
    case 'checked_in':
    case 'escalated':
      return 'brand';
    default:
      return 'neutral';
  }
}

export function formatStatusLabel(status: string): string {
  return status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
