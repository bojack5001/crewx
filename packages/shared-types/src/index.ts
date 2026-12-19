export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'finance_admin'
  | 'operations_manager'
  | 'operations_executive'
  | 'support_executive'
  | 'client'
  | 'freelancer';

export type PortalScope = 'client_mobile' | 'manpower_mobile' | 'operations_web' | 'admin_web';

export type PermissionKey =
  | 'users.read'
  | 'users.write'
  | 'users.suspend'
  | 'roles.assign'
  | 'clients.read'
  | 'clients.verify'
  | 'clients.flag'
  | 'freelancers.read'
  | 'freelancers.verify'
  | 'events.read'
  | 'events.write'
  | 'events.approve'
  | 'recruitment.manage'
  | 'attendance.verify'
  | 'support.manage'
  | 'support.escalate'
  | 'commission.read'
  | 'commission.write'
  | 'commission.approve'
  | 'financials.read'
  | 'financials.reconcile'
  | 'payouts.read'
  | 'payouts.approve'
  | 'payouts.process'
  | 'subscriptions.manage'
  | 'ads.manage'
  | 'reports.operations'
  | 'reports.financial'
  | 'audit.read'
  | 'settings.manage';

export type VerificationStatus =
  | 'not_submitted'
  | 'pending'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'suspended';

export type RecruitmentMode = 'direct_selection' | 'crewx_assisted';

export type EventStatus =
  | 'draft'
  | 'pending_quotation'
  | 'quotation_sent'
  | 'confirmed'
  | 'recruiting'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ApplicationStatus =
  | 'applied'
  | 'under_review'
  | 'shortlisted'
  | 'selected'
  | 'rejected'
  | 'withdrawn';

export type BookingStatus =
  | 'pending_confirmation'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export type BookingWorkerStatus =
  | 'offered'
  | 'accepted'
  | 'declined'
  | 'checked_in'
  | 'checked_out'
  | 'completed'
  | 'no_show'
  | 'replaced'
  | 'cancelled';

export type AttendanceStatus =
  | 'scheduled'
  | 'checked_in'
  | 'late'
  | 'absent'
  | 'checked_out'
  | 'verified'
  | 'discrepancy';

export type CommissionRuleCategory =
  | 'default'
  | 'bulk_recruitment'
  | 'regular_promoter'
  | 'hospitality_staffing'
  | 'technical_staffing'
  | 'urgent_recruitment'
  | 'complex_assisted'
  | 'enterprise_client'
  | 'event_override';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type PaymentStatus =
  | 'pending'
  | 'partial_paid'
  | 'paid'
  | 'failed'
  | 'refund_pending'
  | 'refunded'
  | 'disputed';

export type PayoutStatus =
  | 'pending_verification'
  | 'approved'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'on_hold'
  | 'disputed';

export type LedgerEntryType =
  | 'client_funds_received'
  | 'worker_payout_liability'
  | 'crewx_platform_revenue'
  | 'tax_liability'
  | 'gateway_charge'
  | 'refund'
  | 'adjustment';

export type SupportTicketCategory =
  | 'client_complaint'
  | 'worker_complaint'
  | 'payment_issue'
  | 'booking_dispute'
  | 'event_incident'
  | 'verification_escalation'
  | 'general';

export type SupportTicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type SupportTicketStatus = 'open' | 'in_progress' | 'escalated' | 'resolved' | 'closed';

export type AdPlacement =
  | 'client_home'
  | 'manpower_home'
  | 'job_listing'
  | 'event_discovery'
  | 'web_banner';

export type EventCategorySlug =
  | 'corporate_events'
  | 'weddings'
  | 'music_events'
  | 'dance_events'
  | 'comedy_shows'
  | 'sports_events'
  | 'cricket_events'
  | 'football_events'
  | 'college_events'
  | 'exhibitions'
  | 'brand_promotions'
  | 'product_launches'
  | 'gaming_events'
  | 'indoor_events'
  | 'outdoor_events'
  | 'other_events';

export const EVENT_CATEGORY_LABELS: Record<EventCategorySlug, string> = {
  corporate_events: 'Corporate Events',
  weddings: 'Weddings',
  music_events: 'Music Events',
  dance_events: 'Dance Events',
  comedy_shows: 'Comedy Shows',
  sports_events: 'Sports Events',
  cricket_events: 'Cricket Events',
  football_events: 'Football Events',
  college_events: 'College Events',
  exhibitions: 'Exhibitions',
  brand_promotions: 'Brand Promotions',
  product_launches: 'Product Launches',
  gaming_events: 'Gaming Events',
  indoor_events: 'Indoor Events',
  outdoor_events: 'Outdoor Events',
  other_events: 'Other Events',
};

export interface Profile {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string;
  avatar_url: string | null;
  city: string | null;
  is_active: boolean;
  is_suspended: boolean;
  terms_accepted_at: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRecord {
  id: string;
  user_id: string;
  role: UserRole;
  assigned_by: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ClientProfile {
  id: string;
  user_id: string;
  company_name: string;
  company_type: string | null;
  gstin: string | null;
  pan_number: string | null;
  billing_address: string | null;
  city: string;
  state: string;
  contact_person: string;
  contact_phone: string;
  contact_email: string | null;
  verification_status: VerificationStatus;
  is_flagged: boolean;
  flag_reason: string | null;
  subscription_tier: string;
  rating_avg: number;
  total_events_count: number;
  created_at: string;
  updated_at: string;
}

export interface FreelancerProfile {
  id: string;
  user_id: string;
  date_of_birth: string | null;
  gender: string | null;
  current_location: string;
  preferred_locations: string[];
  languages: string[];
  education: string | null;
  experience_years: number;
  experience_summary: string | null;
  skills: string[];
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  payout_account_holder: string | null;
  payout_bank_name: string | null;
  payout_account_last4: string | null;
  payout_ifsc: string | null;
  payout_upi_id: string | null;
  verification_status: VerificationStatus;
  onboarding_stage: string;
  profile_completion_percent: number;
  rating_avg: number;
  completed_assignments_count: number;
  created_at: string;
  updated_at: string;
}

export interface EventRecord {
  id: string;
  client_id: string;
  category_id: string;
  category_slug?: EventCategorySlug;
  title: string;
  description: string | null;
  city: string;
  venue_name: string;
  full_address: string;
  latitude: number | null;
  longitude: number | null;
  google_maps_url: string | null;
  event_date: string;
  start_time: string;
  end_time: string;
  poster_url: string | null;
  client_instructions: string | null;
  recruitment_mode: RecruitmentMode;
  status: EventStatus;
  is_urgent: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventRequirement {
  id: string;
  event_id: string;
  job_role: string;
  quantity_required: number;
  quantity_filled: number;
  gender_eligibility: string | null;
  gender_justification: string | null;
  required_skills: string[];
  min_experience_years: number;
  languages_required: string[];
  min_age: number | null;
  max_age: number | null;
  dress_code: string | null;
  working_hours: number;
  break_details: string | null;
  worker_payout_per_person: number;
  transport_provided: boolean;
  transport_details: string | null;
  food_provided: boolean;
  food_details: string | null;
  accommodation_provided: boolean;
  accommodation_details: string | null;
  special_instructions: string | null;
  recruitment_mode: RecruitmentMode;
  application_deadline: string | null;
  status: 'open' | 'shortlisting' | 'filled' | 'closed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface JobApplication {
  id: string;
  requirement_id: string;
  event_id: string;
  freelancer_id: string;
  status: ApplicationStatus;
  cover_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  event_id: string;
  client_id: string;
  quotation_id: string | null;
  booking_code: string;
  status: BookingStatus;
  recruitment_mode: RecruitmentMode;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingWorker {
  id: string;
  booking_id: string;
  requirement_id: string;
  freelancer_id: string;
  agreed_worker_payout: number;
  status: BookingWorkerStatus;
  reporting_location: string | null;
  reporting_time: string | null;
  coordinator_name: string | null;
  coordinator_phone: string | null;
  checkin_otp: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommissionRule {
  id: string;
  name: string;
  category: CommissionRuleCategory;
  event_id: string | null;
  client_id: string | null;
  commission_percent: number;
  min_allowed_percent: number;
  max_allowed_percent: number;
  effective_from: string;
  effective_until: string | null;
  reason: string;
  approval_status: ApprovalStatus;
  is_active: boolean;
  created_by: string;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommissionSnapshot {
  id: string;
  quotation_id: string | null;
  booking_id: string | null;
  event_id: string;
  commission_rule_id: string | null;
  commission_percent: number;
  worker_payout_total: number;
  crewx_commission_amount: number;
  client_subtotal: number;
  tax_percent: number;
  tax_amount: number;
  gateway_fee_amount: number;
  client_grand_total: number;
  calculation_basis: string;
  is_locked: boolean;
  locked_at: string;
  created_by: string;
}

export interface Quotation {
  id: string;
  event_id: string;
  client_id: string;
  quotation_number: string;
  worker_payout_total: number;
  platform_fee_amount: number;
  tax_amount: number;
  other_charges_amount: number;
  total_amount: number;
  advance_amount: number;
  remaining_balance: number;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'expired';
  approved_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface WorkerPayout {
  id: string;
  booking_worker_id: string;
  booking_id: string;
  event_id: string;
  freelancer_id: string;
  gross_amount: number;
  deductions_amount: number;
  net_payout_amount: number;
  status: PayoutStatus;
  provider_name: string | null;
  provider_payout_id: string | null;
  transaction_reference: string | null;
  idempotency_key: string;
  failure_reason: string | null;
  rejection_reason: string | null;
  verified_by: string | null;
  approved_by: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FinancialLedgerEntry {
  id: string;
  reference_id: string;
  entry_type: LedgerEntryType;
  direction: 'credit' | 'debit';
  amount: number;
  currency: 'INR';
  event_id: string | null;
  booking_id: string | null;
  payment_id: string | null;
  worker_payout_id: string | null;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SubscriptionPlan {
  id: string;
  slug: string;
  name: string;
  price_monthly_inr: number;
  is_custom_pricing: boolean;
  features: string[];
  is_active: boolean;
  created_at: string;
}

export interface Advertisement {
  id: string;
  title: string;
  banner_url: string;
  target_url: string | null;
  placement: AdPlacement;
  target_audience: 'client' | 'freelancer' | 'all';
  starts_at: string;
  ends_at: string;
  impressions_count: number;
  clicks_count: number;
  is_active: boolean;
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  reference_type: string | null;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  ticket_number: string;
  created_by: string;
  assigned_to: string | null;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  subject: string;
  description: string;
  event_id: string | null;
  booking_id: string | null;
  escalated_to_admin: boolean;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_user_id: string | null;
  actor_role: UserRole | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  previous_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  reason: string | null;
  created_at: string;
}
