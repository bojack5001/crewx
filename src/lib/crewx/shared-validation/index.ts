import { z } from 'zod';

export const MIN_COMMISSION_PERCENT = 10;
export const MAX_COMMISSION_PERCENT = 40;

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

export const emailLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const phoneOtpRequestSchema = z.object({
  phone: phoneSchema,
});

export const phoneOtpVerifySchema = z.object({
  phone: phoneSchema,
  token: z.string().trim().length(6, 'Enter the 6-digit OTP'),
});

export const clientProfileSchema = z.object({
  company_name: z.string().trim().min(2, 'Company name is required').max(150),
  company_type: z.string().trim().min(2).max(80).optional().or(z.literal('')),
  gstin: z
    .string()
    .trim()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
    .optional()
    .or(z.literal('')),
  billing_address: z.string().trim().min(5, 'Billing address is required').max(400),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  contact_person: z.string().trim().min(2, 'Contact person is required').max(120),
  contact_phone: phoneSchema,
  contact_email: z.string().trim().email().optional().or(z.literal('')),
  terms_accepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept Terms & Privacy Policy' }),
  }),
});

export const freelancerProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(120),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).optional(),
  phone: phoneSchema,
  email: z.string().trim().email('Valid email required'),
  current_location: z.string().trim().min(2, 'Current city/area is required').max(120),
  preferred_locations: z.array(z.string().trim().min(2)).min(1, 'Select at least one preferred location'),
  languages: z.array(z.string().trim().min(2)).min(1, 'Select at least one language'),
  education: z.string().trim().max(150).optional().or(z.literal('')),
  experience_years: z.coerce.number().min(0).max(50),
  experience_summary: z.string().trim().max(1000).optional().or(z.literal('')),
  skills: z.array(z.string().trim().min(2)).min(1, 'Add at least one skill'),
  emergency_contact_name: z.string().trim().min(2, 'Emergency contact name is required').max(120),
  emergency_contact_phone: phoneSchema,
  payout_account_holder: z.string().trim().min(2, 'Account holder name required').max(120),
  payout_bank_name: z.string().trim().min(2, 'Bank name required').max(120).optional().or(z.literal('')),
  payout_account_number: z.string().trim().min(6).max(20).optional().or(z.literal('')),
  payout_ifsc: z
    .string()
    .trim()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code')
    .optional()
    .or(z.literal('')),
  payout_upi_id: z
    .string()
    .trim()
    .regex(/^[\w.-]+@[\w.-]+$/, 'Invalid UPI ID')
    .optional()
    .or(z.literal('')),
});

export const eventRequirementSchema = z
  .object({
    job_role: z.string().trim().min(2, 'Job role is required').max(120),
    quantity_required: z.coerce.number().int().min(1, 'At least 1 worker required').max(2000),
    gender_eligibility: z.enum(['any', 'female_only', 'male_only']).default('any'),
    gender_justification: z.string().trim().max(300).optional().or(z.literal('')),
    required_skills: z.array(z.string().trim().min(1)).default([]),
    min_experience_years: z.coerce.number().min(0).max(30).default(0),
    languages_required: z.array(z.string().trim().min(1)).default([]),
    min_age: z.coerce.number().int().min(18, 'Minimum legal working age is 18').max(65).optional(),
    max_age: z.coerce.number().int().min(18).max(70).optional(),
    dress_code: z.string().trim().max(200).optional().or(z.literal('')),
    working_hours: z.coerce.number().min(1, 'Minimum 1 hour').max(24, 'Maximum 24 hours per shift'),
    break_details: z.string().trim().max(250).optional().or(z.literal('')),
    worker_payout_per_person: z.coerce.number().min(300, 'Minimum payout per worker is ₹300').max(100000),
    transport_provided: z.boolean().default(false),
    transport_details: z.string().trim().max(250).optional().or(z.literal('')),
    food_provided: z.boolean().default(false),
    food_details: z.string().trim().max(250).optional().or(z.literal('')),
    accommodation_provided: z.boolean().default(false),
    accommodation_details: z.string().trim().max(250).optional().or(z.literal('')),
    special_instructions: z.string().trim().max(500).optional().or(z.literal('')),
    recruitment_mode: z.enum(['direct_selection', 'crewx_assisted']).default('crewx_assisted'),
    application_deadline: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.gender_eligibility !== 'any' && (!data.gender_justification || data.gender_justification.length < 10)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['gender_justification'],
        message: 'A bona fide role & legal justification (min 10 chars) is required when specifying gender eligibility',
      });
    }
    if (data.min_age && data.max_age && data.max_age < data.min_age) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max_age'],
        message: 'Maximum age must be greater than or equal to minimum age',
      });
    }
  });

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Event name is required').max(160),
  category_slug: z.enum([
    'corporate_events',
    'weddings',
    'music_events',
    'dance_events',
    'comedy_shows',
    'sports_events',
    'cricket_events',
    'football_events',
    'college_events',
    'exhibitions',
    'brand_promotions',
    'product_launches',
    'gaming_events',
    'indoor_events',
    'outdoor_events',
    'other_events',
  ]),
  description: z.string().trim().min(10, 'Provide an event description').max(2000),
  city: z.string().trim().min(2, 'City is required').max(80),
  venue_name: z.string().trim().min(2, 'Venue / location name is required').max(160),
  full_address: z.string().trim().min(5, 'Full address is required').max(400),
  google_maps_url: z.string().trim().url('Enter a valid Google Maps URL').optional().or(z.literal('')),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  end_time: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
  client_instructions: z.string().trim().max(1000).optional().or(z.literal('')),
  recruitment_mode: z.enum(['direct_selection', 'crewx_assisted']).default('crewx_assisted'),
  is_urgent: z.boolean().default(false),
  requirements: z.array(eventRequirementSchema).min(1, 'Add at least one manpower requirement'),
});

export const commissionRuleSchema = z.object({
  name: z.string().trim().min(3, 'Rule name is required').max(120),
  category: z.enum([
    'default',
    'bulk_recruitment',
    'regular_promoter',
    'hospitality_staffing',
    'technical_staffing',
    'urgent_recruitment',
    'complex_assisted',
    'enterprise_client',
    'event_override',
  ]),
  event_id: z.string().uuid().nullable().optional(),
  client_id: z.string().uuid().nullable().optional(),
  commission_percent: z.coerce
    .number()
    .min(MIN_COMMISSION_PERCENT, `Commission cannot be below ${MIN_COMMISSION_PERCENT}%`)
    .max(MAX_COMMISSION_PERCENT, `Commission cannot exceed ${MAX_COMMISSION_PERCENT}%`),
  effective_from: z.string().min(1, 'Effective date is required'),
  effective_until: z.string().nullable().optional(),
  reason: z.string().trim().min(5, 'Audit reason/remarks is required (min 5 chars)').max(500),
  approval_status: z.enum(['pending', 'approved', 'rejected']).default('approved'),
});

export const supportTicketSchema = z.object({
  category: z.enum([
    'client_complaint',
    'worker_complaint',
    'payment_issue',
    'booking_dispute',
    'event_incident',
    'verification_escalation',
    'general',
  ]),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  subject: z.string().trim().min(4, 'Subject is required').max(160),
  description: z.string().trim().min(10, 'Describe the issue clearly').max(2000),
  event_id: z.string().uuid().optional().nullable(),
  booking_id: z.string().uuid().optional().nullable(),
});

export const subscriptionPlanSchema = z.object({
  slug: z.string().trim().min(2).max(50),
  name: z.string().trim().min(2).max(80),
  price_monthly_inr: z.coerce.number().min(0),
  is_custom_pricing: z.boolean().default(false),
  features: z.array(z.string().trim().min(2)).min(1),
  is_active: z.boolean().default(true),
});

export const advertisementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  banner_url: z.string().trim().url('Valid banner URL required'),
  target_url: z.string().trim().url().optional().or(z.literal('')),
  placement: z.enum(['client_home', 'manpower_home', 'job_listing', 'event_discovery', 'web_banner']),
  target_audience: z.enum(['client', 'freelancer', 'all']).default('all'),
  starts_at: z.string().min(1),
  ends_at: z.string().min(1),
  is_active: z.boolean().default(true),
});

export const attendanceCheckSchema = z.object({
  booking_worker_id: z.string().uuid(),
  otp: z.string().trim().length(6, '6-digit check-in OTP required'),
  action: z.enum(['check_in', 'check_out']),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});
