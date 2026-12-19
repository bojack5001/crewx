import {
  EVENT_CATEGORY_LABELS,
  type EventCategorySlug,
  type RecruitmentMode,
  type UserRole,
  type VerificationStatus,
} from '@crewx/shared-types';
import { calculateQuotation } from '@crewx/business-logic';

export const MANPOWER_ROLES = [
  'Promoters',
  'Brand Ambassadors',
  'Event Professionals (Male & Female)',
  'Hostesses & Hospitality Professionals',
  'Event Volunteers',
  'Registration Staff',
  'Ushers',
  'Event Coordinators',
  'Event Managers',
  'Stage Managers',
  'Technical Crew',
  'Sound Engineers',
  'Lighting Technicians',
  'Setup Crew',
  'Dismantling Crew',
  'Logistics Crew',
  'Backstage Crew',
  'Sports Event Crew',
  'Exhibition Crew',
  'Other Approved Event Roles',
] as const;

export const EVENT_CATEGORIES = (
  Object.entries(EVENT_CATEGORY_LABELS) as Array<[EventCategorySlug, string]>
).map(([slug, name]) => ({ slug, name }));

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  city: string;
  status: 'active' | 'suspended';
  lastLogin: string;
  isDemo: true;
}

export interface DemoClient {
  id: string;
  userId: string;
  companyName: string;
  companyType: string;
  gstin: string;
  billingAddress: string;
  city: string;
  state: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  verificationStatus: VerificationStatus;
  subscriptionTier: 'starter' | 'business' | 'professional' | 'enterprise';
  ratingAvg: number;
  isFlagged: boolean;
  isDemo: true;
}

export interface DemoFreelancer {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  preferredLocations: string[];
  languages: string[];
  education: string;
  experienceYears: number;
  skills: string[];
  bio: string;
  emergencyContact: string;
  upiId: string;
  bankLast4: string;
  verificationStatus: VerificationStatus;
  profileCompletion: number;
  ratingAvg: number;
  completedEvents: number;
  availableDates: string[];
  unavailableDates: string[];
  internalNotes: string;
  isDemo: true;
}

export interface DemoRequirement {
  id: string;
  eventId: string;
  jobRole: string;
  quantityRequired: number;
  quantitySelected: number;
  shiftHours: number;
  workerPayout: number;
  skills: string[];
  experienceYears: number;
  languages: string[];
  dressCode: string;
  food: boolean;
  transport: boolean;
  accommodation: boolean;
  instructions: string;
  status: 'open' | 'shortlisting' | 'filled' | 'closed';
}

export interface DemoEvent {
  id: string;
  clientId: string;
  title: string;
  categorySlug: EventCategorySlug;
  description: string;
  venue: string;
  address: string;
  city: string;
  mapsUrl: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  recruitmentMode: RecruitmentMode;
  status: 'draft' | 'pending_quotation' | 'quotation_sent' | 'confirmed' | 'recruiting' | 'in_progress' | 'completed' | 'cancelled';
  isUrgent: boolean;
  isDemo: true;
}

export interface DemoApplication {
  id: string;
  eventId: string;
  requirementId: string;
  freelancerId: string;
  status: 'applied' | 'under_review' | 'shortlisted' | 'selected' | 'rejected' | 'withdrawn';
  coverNote: string;
  appliedAt: string;
}

export interface DemoBooking {
  id: string;
  bookingCode: string;
  eventId: string;
  clientId: string;
  freelancerId: string;
  requirementId: string;
  agreedPayout: number;
  status: 'offered' | 'confirmed' | 'checked_in' | 'checked_out' | 'completed' | 'cancelled' | 'replacement_requested';
  attendanceStatus: 'scheduled' | 'checked_in' | 'late' | 'absent' | 'checked_out' | 'verified';
  checkInOtp: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  reportingLocation: string;
  reportingTime: string;
  coordinatorName: string;
  coordinatorPhone: string;
  createdAt: string;
}

export interface DemoCommissionRule {
  id: string;
  name: string;
  category:
    | 'default'
    | 'promoters'
    | 'hospitality'
    | 'hostesses'
    | 'volunteers'
    | 'technical'
    | 'logistics'
    | 'bulk'
    | 'urgent'
    | 'assisted'
    | 'enterprise'
    | 'event_override';
  eventId?: string;
  commissionPercent: number;
  effectiveFrom: string;
  reason: string;
  approvalStatus: 'approved' | 'pending' | 'rejected';
  updatedBy: string;
  updatedAt: string;
}

export interface DemoCommissionSnapshot {
  id: string;
  quotationNumber: string;
  eventId: string;
  commissionPercent: number;
  workerPayoutTotal: number;
  crewxCommission: number;
  clientSubtotal: number;
  taxAmount: number;
  grandTotal: number;
  advanceAmount: number;
  balanceAmount: number;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  lockedAt: string;
}

export interface DemoPayout {
  id: string;
  bookingId: string;
  eventId: string;
  freelancerId: string;
  amount: number;
  deductions: 0;
  status: 'pending_verification' | 'approved' | 'processing' | 'paid' | 'failed' | 'on_hold' | 'disputed';
  reference: string;
  expectedDate: string;
  paidAt: string | null;
  reason?: string;
}

export interface DemoPayment {
  id: string;
  eventId: string;
  clientId: string;
  quotationNumber: string;
  type: 'advance' | 'balance' | 'full';
  amountDue: number;
  amountPaid: number;
  status: 'pending' | 'partial_paid' | 'paid' | 'failed' | 'refund_pending' | 'refunded';
  mode: 'DEMO_TEST';
  createdAt: string;
}

export interface DemoTicket {
  id: string;
  ticketNumber: string;
  createdByName: string;
  role: UserRole;
  category: 'client_complaint' | 'worker_complaint' | 'payment_dispute' | 'attendance_issue' | 'event_incident';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'escalated' | 'resolved';
  subject: string;
  description: string;
  assignedTo: string;
  resolutionNotes: string;
  createdAt: string;
}

export interface DemoAd {
  id: string;
  title: string;
  placement: 'client_home' | 'manpower_home' | 'job_listing' | 'event_discovery' | 'web_banner';
  audience: 'client' | 'freelancer' | 'all';
  startsAt: string;
  endsAt: string;
  impressions: number;
  clicks: number;
  isActive: boolean;
}

export interface DemoSubscriptionPlan {
  id: string;
  slug: 'starter' | 'business' | 'professional' | 'enterprise';
  name: string;
  priceMonthly: number;
  isCustom: boolean;
  features: string[];
  activeSubscribers: number;
  isActive: boolean;
}

export interface DemoNotification {
  id: string;
  role: UserRole | 'all';
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
}

export interface DemoAuditLog {
  id: string;
  actor: string;
  role: UserRole;
  action: string;
  entity: string;
  previousValue?: string;
  newValue?: string;
  reason: string;
  timestamp: string;
}

export interface DemoDatabase {
  users: DemoUser[];
  clients: DemoClient[];
  freelancers: DemoFreelancer[];
  events: DemoEvent[];
  requirements: DemoRequirement[];
  applications: DemoApplication[];
  bookings: DemoBooking[];
  commissionRules: DemoCommissionRule[];
  commissionSnapshots: DemoCommissionSnapshot[];
  payouts: DemoPayout[];
  payments: DemoPayment[];
  tickets: DemoTicket[];
  ads: DemoAd[];
  subscriptionPlans: DemoSubscriptionPlan[];
  notifications: DemoNotification[];
  auditLogs: DemoAuditLog[];
  settings: {
    defaultCommissionPercent: number;
    taxPercent: number;
    advancePercent: number;
    pilotCities: string[];
    paymentProviderMode: 'sandbox_test';
    cancellationFreeHours: number;
  };
}

const NAMES = [
  'Arjun Karthik', 'Divya Lakshmi', 'Praveen Raj', 'Sneha Krishnan', 'Vignesh Babu',
  'Keerthana Devi', 'Surya Narayanan', 'Ananya Sundar', 'Harish Kumar', 'Meenakshi Iyer',
  'Rohan Menon', 'Pooja Nair', 'Karthikeyan S', 'Nandini Rao', 'Sanjay Venkat',
  'Aishwarya Balaji', 'Deepak Sharma', 'Swathi Murugan', 'Naveen Prasad', 'Shruti Hegde',
  'Ajay Krishnan', 'Bhavana Shetty', 'Dinesh Pandian', 'Gayathri Mohan', 'Kiran Kumar',
  'Lavanya Subramani', 'Manoj Prabhu', 'Nithya Selvam', 'Rahul Verma', 'Soundarya Ramesh',
];

const SKILL_SETS = [
  ['Promoters', 'Brand Ambassadors', 'Crowd Management'],
  ['Hostesses & Hospitality Professionals', 'Registration Staff', 'Guest Relations'],
  ['Technical Crew', 'Sound Engineers', 'Lighting Technicians'],
  ['Event Volunteers', 'Ushers', 'Registration Staff'],
  ['Setup Crew', 'Dismantling Crew', 'Logistics Crew'],
  ['Stage Managers', 'Backstage Crew', 'Event Coordinators'],
];

function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createInitialDemoDatabase(): DemoDatabase {
  const users: DemoUser[] = [
    { id: 'u-super', name: 'Jagan Admin', email: 'jagan.admin@crewx.in', phone: '+919840000001', role: 'super_admin', city: 'Chennai', status: 'active', lastLogin: new Date().toISOString(), isDemo: true },
    { id: 'u-fin', name: 'Lakshmi Narayanan', email: 'finance@crewx.in', phone: '+919840000002', role: 'finance_admin', city: 'Chennai', status: 'active', lastLogin: new Date().toISOString(), isDemo: true },
    { id: 'u-ops-1', name: 'Jagan Ops', email: 'jagan@crewx.in', phone: '+919840000003', role: 'operations_manager', city: 'Chennai', status: 'active', lastLogin: new Date().toISOString(), isDemo: true },
    { id: 'u-ops-2', name: 'Priya Dharshini', email: 'ops.exec@crewx.in', phone: '+919840000004', role: 'operations_executive', city: 'Chennai', status: 'active', lastLogin: new Date().toISOString(), isDemo: true },
    { id: 'u-cli-1', name: 'Ramesh Subramanian', email: 'events@coromandeltech.in', phone: '+919840100001', role: 'client', city: 'Chennai', status: 'active', lastLogin: new Date().toISOString(), isDemo: true },
    { id: 'u-cli-2', name: 'Kavitha Madhavan', email: 'brand@madraslive.in', phone: '+919840100002', role: 'client', city: 'Chennai', status: 'active', lastLogin: new Date().toISOString(), isDemo: true },
    { id: 'u-cli-3', name: 'Siddharth Hegde', email: 'ops@bengaluruexpo.in', phone: '+919845100003', role: 'client', city: 'Bengaluru', status: 'active', lastLogin: new Date().toISOString(), isDemo: true },
  ];

  const clients: DemoClient[] = [
    { id: 'c-1', userId: 'u-cli-1', companyName: 'Coromandel Tech Solutions Pvt Ltd', companyType: 'Corporate', gstin: '33AAACC1234D1Z5', billingAddress: 'TIDEL Park, Taramani, Chennai 600113', city: 'Chennai', state: 'Tamil Nadu', contactPerson: 'Ramesh Subramanian', contactPhone: '+919840100001', contactEmail: 'events@coromandeltech.in', verificationStatus: 'verified', subscriptionTier: 'professional', ratingAvg: 4.8, isFlagged: false, isDemo: true },
    { id: 'c-2', userId: 'u-cli-2', companyName: 'Madras Live Entertainment', companyType: 'Event Agency', gstin: '33AAACM5678E1Z2', billingAddress: 'Nungambakkam High Rd, Chennai 600034', city: 'Chennai', state: 'Tamil Nadu', contactPerson: 'Kavitha Madhavan', contactPhone: '+919840100002', contactEmail: 'brand@madraslive.in', verificationStatus: 'verified', subscriptionTier: 'business', ratingAvg: 4.7, isFlagged: false, isDemo: true },
    { id: 'c-3', userId: 'u-cli-3', companyName: 'Bengaluru Expo Collective', companyType: 'Exhibitions', gstin: '29AAACB9999F1Z1', billingAddress: 'Indiranagar 100ft Rd, Bengaluru 560038', city: 'Bengaluru', state: 'Karnataka', contactPerson: 'Siddharth Hegde', contactPhone: '+919845100003', contactEmail: 'ops@bengaluruexpo.in', verificationStatus: 'pending', subscriptionTier: 'starter', ratingAvg: 4.5, isFlagged: false, isDemo: true },
  ];

  // 30 Freelancers
  const freelancers: DemoFreelancer[] = NAMES.map((name, idx) => {
    const i = idx + 1;
    const city = i <= 22 ? 'Chennai' : 'Bengaluru';
    const skills = SKILL_SETS[idx % SKILL_SETS.length];
    const verificationStatus: VerificationStatus =
      i <= 24 ? 'verified' : i <= 27 ? 'under_review' : i <= 29 ? 'pending' : 'not_submitted';
    return {
      id: `f-${i}`,
      userId: `u-fl-${i}`,
      fullName: name,
      email: `crew${i}@crewx.in`,
      phone: `+9199402${String(i).padStart(5, '0')}`,
      city,
      preferredLocations: city === 'Chennai' ? ['Chennai', 'Bengaluru'] : ['Bengaluru', 'Chennai'],
      languages: city === 'Chennai' ? ['Tamil', 'English'] : ['Kannada', 'English', 'Hindi'],
      education: i % 3 === 0 ? 'B.Tech / Event Tech' : 'B.Com / Hospitality',
      experienceYears: (i % 5) + 1,
      skills,
      bio: `Verified ${skills[0]} specialist across corporate, live music, sports, and brand activation events in ${city}.`,
      emergencyContact: `+9198409${String(i).padStart(5, '0')}`,
      upiId: `crew${i}@okhdfcbank`,
      bankLast4: String(1000 + i * 7).slice(-4),
      verificationStatus,
      profileCompletion: verificationStatus === 'verified' ? 100 : verificationStatus === 'under_review' ? 85 : 65,
      ratingAvg: Number((4.4 + (i % 6) * 0.1).toFixed(1)),
      completedEvents: verificationStatus === 'verified' ? (i % 9) + 3 : 0,
      availableDates: [dateOffset(2), dateOffset(5), dateOffset(7), dateOffset(10), dateOffset(14)],
      unavailableDates: [dateOffset(3)],
      internalNotes: verificationStatus === 'verified' ? 'Background & ID checked.' : 'Pending document sign-off.',
      isDemo: true,
    };
  });

  // 10 Events
  const events: DemoEvent[] = [
    { id: 'e-1', clientId: 'c-1', title: 'Coromandel Corporate Annual Day 2026', categorySlug: 'corporate_events', description: 'Annual employee summit and awards gala for 1,500 delegates.', venue: 'Chennai Trade Centre', address: 'Mount Poonamallee High Rd, Nandambakkam, Chennai 600089', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=13.0102,80.1846', eventDate: dateOffset(7), startTime: '09:00', endTime: '19:00', recruitmentMode: 'crewx_assisted', status: 'recruiting', isUrgent: false, isDemo: true },
    { id: 'e-2', clientId: 'c-2', title: 'Marina Sunset Music Festival', categorySlug: 'music_events', description: 'Outdoor indie & electronic festival with 6,000 attendees.', venue: 'YMCA Grounds Royapettah', address: 'Royapettah High Rd, Chennai 600014', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=13.0524,80.2610', eventDate: dateOffset(11), startTime: '15:00', endTime: '23:00', recruitmentMode: 'direct_selection', status: 'recruiting', isUrgent: false, isDemo: true },
    { id: 'e-3', clientId: 'c-2', title: 'Chepauk T20 Fan Park Activation', categorySlug: 'cricket_events', description: 'Matchday sponsor booths, jersey activations & VIP lounge hospitality.', venue: 'MA Chidambaram Stadium Precinct', address: 'Wallajah Rd, Chepauk, Chennai 600005', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=13.0628,80.2793', eventDate: dateOffset(-3), startTime: '14:00', endTime: '22:00', recruitmentMode: 'crewx_assisted', status: 'completed', isUrgent: true, isDemo: true },
    { id: 'e-4', clientId: 'c-3', title: 'Bengaluru Mobility Tech Expo', categorySlug: 'exhibitions', description: 'EV & mobility showcase with registration desks and product promoters.', venue: 'BIEC Exhibition Centre', address: 'Tumkur Rd, Madavara, Bengaluru 562123', city: 'Bengaluru', mapsUrl: 'https://maps.google.com/?q=13.0625,77.4754', eventDate: dateOffset(15), startTime: '08:30', endTime: '18:30', recruitmentMode: 'crewx_assisted', status: 'quotation_sent', isUrgent: false, isDemo: true },
    { id: 'e-5', clientId: 'c-1', title: 'T. Nagar Flagship Smartphone Launch', categorySlug: 'product_launches', description: 'High-energy retail launch requiring promoters and hostesses.', venue: 'Pondy Bazaar Atrium', address: 'Sir Thyagaraya Rd, T. Nagar, Chennai 600017', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=13.0418,80.2341', eventDate: dateOffset(4), startTime: '10:00', endTime: '20:00', recruitmentMode: 'crewx_assisted', status: 'recruiting', isUrgent: true, isDemo: true },
    { id: 'e-6', clientId: 'c-2', title: 'ECR Grand Heritage Wedding', categorySlug: 'weddings', description: '3-day destination wedding needing hospitality & guest coordinators.', venue: 'Taj Fisherman’s Cove', address: 'Covelong Beach, ECR, Chennai 603112', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=12.7904,80.2528', eventDate: dateOffset(18), startTime: '11:00', endTime: '23:00', recruitmentMode: 'direct_selection', status: 'confirmed', isUrgent: false, isDemo: true },
    { id: 'e-7', clientId: 'c-1', title: 'Chennai Esports Arena Finals', categorySlug: 'gaming_events', description: 'LAN finals with stage crew, ushers, and registration teams.', venue: 'Express Avenue Mall Atrium', address: 'Royapettah, Chennai 600014', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=13.0587,80.2641', eventDate: dateOffset(9), startTime: '11:00', endTime: '21:00', recruitmentMode: 'crewx_assisted', status: 'recruiting', isUrgent: false, isDemo: true },
    { id: 'e-8', clientId: 'c-2', title: 'Standup Comedy Night — Guindy', categorySlug: 'comedy_shows', description: 'Sold-out arena comedy show requiring ushers and AV support.', venue: 'The Music Academy', address: 'TTK Rd, Alwarpet, Chennai 600014', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=13.0472,80.2580', eventDate: dateOffset(-6), startTime: '17:00', endTime: '22:00', recruitmentMode: 'direct_selection', status: 'completed', isUrgent: false, isDemo: true },
    { id: 'e-9', clientId: 'c-3', title: 'Bengaluru Inter-College Dance Fest', categorySlug: 'dance_events', description: 'Backstage crew, lighting techs, and event volunteers.', venue: 'Palace Grounds', address: 'Jayamahal Main Rd, Bengaluru 560006', city: 'Bengaluru', mapsUrl: 'https://maps.google.com/?q=12.9988,77.5921', eventDate: dateOffset(22), startTime: '09:30', endTime: '21:30', recruitmentMode: 'crewx_assisted', status: 'recruiting', isUrgent: false, isDemo: true },
    { id: 'e-10', clientId: 'c-1', title: 'Chennai Marathon Hydration & Finish Line', categorySlug: 'sports_events', description: 'Early morning sports volunteers, logistics, and crowd teams.', venue: 'Island Grounds', address: 'Anna Salai, Chennai 600009', city: 'Chennai', mapsUrl: 'https://maps.google.com/?q=13.0764,80.2785', eventDate: dateOffset(28), startTime: '04:30', endTime: '12:00', recruitmentMode: 'crewx_assisted', status: 'pending_quotation', isUrgent: false, isDemo: true },
  ];

  // Requirements (multiple per event, matching prompt's exact Corporate Annual Day example!)
  const requirements: DemoRequirement[] = [
    { id: 'r-1', eventId: 'e-1', jobRole: 'Promoters', quantityRequired: 20, quantitySelected: 12, shiftHours: 8, workerPayout: 1200, skills: ['Promoters', 'Brand Ambassadors'], experienceYears: 1, languages: ['Tamil', 'English'], dressCode: 'Black blazer & formal shoes', food: true, transport: true, accommodation: false, instructions: 'Report at Gate 2 by 8:15 AM.', status: 'open' },
    { id: 'r-2', eventId: 'e-1', jobRole: 'Hostesses & Hospitality Professionals', quantityRequired: 10, quantitySelected: 7, shiftHours: 8, workerPayout: 1500, skills: ['Hostesses & Hospitality Professionals'], experienceYears: 1, languages: ['English', 'Tamil'], dressCode: 'CREWX formal hospitality attire', food: true, transport: true, accommodation: false, instructions: 'VIP lounge & speaker greeting.', status: 'open' },
    { id: 'r-3', eventId: 'e-1', jobRole: 'Technical Crew', quantityRequired: 4, quantitySelected: 4, shiftHours: 10, workerPayout: 2500, skills: ['Technical Crew', 'Sound Engineers'], experienceYears: 2, languages: ['English'], dressCode: 'All-black crew tee', food: true, transport: false, accommodation: false, instructions: 'Console & LED stage wall support.', status: 'filled' },
    { id: 'r-4', eventId: 'e-2', jobRole: 'Registration Staff', quantityRequired: 12, quantitySelected: 6, shiftHours: 8, workerPayout: 1400, skills: ['Registration Staff'], experienceYears: 1, languages: ['English', 'Tamil'], dressCode: 'Festival crew tee provided', food: true, transport: false, accommodation: false, instructions: 'QR wristband check-in gates.', status: 'open' },
    { id: 'r-5', eventId: 'e-2', jobRole: 'Ushers', quantityRequired: 10, quantitySelected: 4, shiftHours: 8, workerPayout: 1100, skills: ['Ushers', 'Crowd Management'], experienceYears: 0, languages: ['Tamil', 'English'], dressCode: 'Festival crew tee provided', food: true, transport: false, accommodation: false, instructions: 'Zone guidance & VIP aisles.', status: 'open' },
    { id: 'r-6', eventId: 'e-3', jobRole: 'Promoters', quantityRequired: 10, quantitySelected: 10, shiftHours: 8, workerPayout: 2000, skills: ['Promoters'], experienceYears: 1, languages: ['Tamil', 'English'], dressCode: 'Team jersey', food: true, transport: true, accommodation: false, instructions: 'Completed matchday activation.', status: 'filled' },
    { id: 'r-7', eventId: 'e-4', jobRole: 'Exhibition Crew', quantityRequired: 15, quantitySelected: 0, shiftHours: 9, workerPayout: 1600, skills: ['Exhibition Crew', 'Promoters'], experienceYears: 1, languages: ['English', 'Kannada', 'Hindi'], dressCode: 'Business formal', food: true, transport: false, accommodation: false, instructions: 'Booth demos & lead capture.', status: 'open' },
    { id: 'r-8', eventId: 'e-5', jobRole: 'Brand Ambassadors', quantityRequired: 8, quantitySelected: 3, shiftHours: 9, workerPayout: 1800, skills: ['Brand Ambassadors', 'Hostesses & Hospitality Professionals'], experienceYears: 1, languages: ['English', 'Tamil'], dressCode: 'Smart monochrome', food: true, transport: true, accommodation: false, instructions: 'Store activation & product demo.', status: 'open' },
    { id: 'r-9', eventId: 'e-6', jobRole: 'Hostesses & Hospitality Professionals', quantityRequired: 12, quantitySelected: 6, shiftHours: 10, workerPayout: 1900, skills: ['Hostesses & Hospitality Professionals'], experienceYears: 2, languages: ['English', 'Tamil'], dressCode: 'Traditional silk/ethnic formal', food: true, transport: true, accommodation: true, instructions: 'Guest welcome & hamper desk.', status: 'open' },
    { id: 'r-10', eventId: 'e-7', jobRole: 'Stage Managers', quantityRequired: 2, quantitySelected: 1, shiftHours: 10, workerPayout: 3000, skills: ['Stage Managers', 'Backstage Crew'], experienceYears: 3, languages: ['English'], dressCode: 'All-black crew', food: true, transport: false, accommodation: false, instructions: 'Manage tournament stage cues.', status: 'open' },
    { id: 'r-11', eventId: 'e-8', jobRole: 'Sound Engineers', quantityRequired: 2, quantitySelected: 2, shiftHours: 6, workerPayout: 2800, skills: ['Sound Engineers'], experienceYears: 3, languages: ['English'], dressCode: 'Black casual', food: true, transport: false, accommodation: false, instructions: 'Completed live mic mix.', status: 'filled' },
    { id: 'r-12', eventId: 'e-9', jobRole: 'Lighting Technicians', quantityRequired: 6, quantitySelected: 2, shiftHours: 10, workerPayout: 2200, skills: ['Lighting Technicians', 'Technical Crew'], experienceYears: 2, languages: ['English', 'Kannada'], dressCode: 'All-black', food: true, transport: false, accommodation: false, instructions: 'DMX console & truss rigs.', status: 'open' },
    { id: 'r-13', eventId: 'e-10', jobRole: 'Sports Event Crew', quantityRequired: 30, quantitySelected: 0, shiftHours: 7, workerPayout: 1000, skills: ['Sports Event Crew', 'Event Volunteers'], experienceYears: 0, languages: ['Tamil', 'English'], dressCode: 'Marathon dry-fit tee', food: true, transport: true, accommodation: false, instructions: 'Hydration stations every 2km.', status: 'open' },
  ];

  // 50 Job Applications
  const appStatuses: DemoApplication['status'][] = ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn'];
  const applications: DemoApplication[] = Array.from({ length: 50 }, (_, idx) => {
    const req = requirements[idx % requirements.length];
    const fl = freelancers[idx % freelancers.length];
    return {
      id: `a-${idx + 1}`,
      eventId: req.eventId,
      requirementId: req.id,
      freelancerId: fl.id,
      status: appStatuses[idx % appStatuses.length],
      coverNote: `Experienced in ${req.jobRole} with ${fl.experienceYears} years across live events in ${fl.city}.`,
      appliedAt: new Date(Date.now() - idx * 3600_000 * 6).toISOString(),
    };
  });

  // 15 Bookings
  const bookings: DemoBooking[] = Array.from({ length: 15 }, (_, idx) => {
    const req = requirements[idx % requirements.length];
    const ev = events.find((e) => e.id === req.eventId)!;
    const fl = freelancers[idx % 20];
    const isPast = ev.status === 'completed';
    return {
      id: `b-${idx + 1}`,
      bookingCode: `CRX-2026-${1001 + idx}`,
      eventId: ev.id,
      clientId: ev.clientId,
      freelancerId: fl.id,
      requirementId: req.id,
      agreedPayout: req.workerPayout,
      status: isPast ? 'completed' : idx % 5 === 0 ? 'checked_in' : idx % 4 === 0 ? 'offered' : 'confirmed',
      attendanceStatus: isPast ? 'verified' : idx % 5 === 0 ? 'checked_in' : 'scheduled',
      checkInOtp: String(410000 + idx * 1379).slice(0, 6),
      checkInAt: isPast || idx % 5 === 0 ? new Date(Date.now() - 86400_000 * (isPast ? 3 : 0)).toISOString() : null,
      checkOutAt: isPast ? new Date(Date.now() - 86400_000 * 3 + 28800_000).toISOString() : null,
      reportingLocation: `${ev.venue} Gate ${1 + (idx % 3)}`,
      reportingTime: ev.startTime,
      coordinatorName: idx % 2 === 0 ? 'Jagan Ops' : 'Priya Dharshini',
      coordinatorPhone: idx % 2 === 0 ? '+919840000003' : '+919840000004',
      createdAt: new Date(Date.now() - idx * 86400_000).toISOString(),
    };
  });

  // Commission Rules (10%–40%)
  const commissionRules: DemoCommissionRule[] = [
    { id: 'cr-1', name: 'Default Platform Commission', category: 'default', commissionPercent: 20, effectiveFrom: '2026-12-01', reason: 'Standard Chennai pilot fee', approvalStatus: 'approved', updatedBy: 'jagan.admin@crewx.in', updatedAt: new Date().toISOString() },
    { id: 'cr-2', name: 'Large Bulk Recruitment (25+ crew)', category: 'bulk', commissionPercent: 12.5, effectiveFrom: '2026-12-01', reason: 'High-volume client tier (10–15%)', approvalStatus: 'approved', updatedBy: 'finance@crewx.in', updatedAt: new Date().toISOString() },
    { id: 'cr-3', name: 'Promoters Standard', category: 'promoters', commissionPercent: 18, effectiveFrom: '2026-12-01', reason: 'Regular promoter activations (15–20%)', approvalStatus: 'approved', updatedBy: 'finance@crewx.in', updatedAt: new Date().toISOString() },
    { id: 'cr-4', name: 'Hospitality & Hostesses', category: 'hospitality', commissionPercent: 22, effectiveFrom: '2026-12-01', reason: 'Curated hospitality vetting (20–25%)', approvalStatus: 'approved', updatedBy: 'finance@crewx.in', updatedAt: new Date().toISOString() },
    { id: 'cr-5', name: 'Technical Crew Tier', category: 'technical', commissionPercent: 25, effectiveFrom: '2026-12-01', reason: 'Specialized AV/stage engineers (20–30%)', approvalStatus: 'approved', updatedBy: 'finance@crewx.in', updatedAt: new Date().toISOString() },
    { id: 'cr-6', name: 'Urgent Recruitment (<48h)', category: 'urgent', commissionPercent: 30, effectiveFrom: '2026-12-01', reason: 'Rapid mobilization SLA (25–35%)', approvalStatus: 'approved', updatedBy: 'jagan.admin@crewx.in', updatedAt: new Date().toISOString() },
    { id: 'cr-7', name: 'Complex Assisted Deployment', category: 'assisted', commissionPercent: 35, effectiveFrom: '2026-12-01', reason: 'Full onsite supervision (30–40%)', approvalStatus: 'approved', updatedBy: 'jagan.admin@crewx.in', updatedAt: new Date().toISOString() },
  ];

  // Immutable Commission Snapshots & Quotations
  const buildSnap = (id: string, qNo: string, eventId: string, pct: number, status: DemoCommissionSnapshot['status']): DemoCommissionSnapshot => {
    const items = requirements
      .filter((r) => r.eventId === eventId)
      .map((r) => ({ jobRole: r.jobRole, quantity: r.quantityRequired, workerPayoutPerPerson: r.workerPayout }));
    const calc = calculateQuotation({ items, commissionPercent: pct, taxPercent: 18, advancePercent: 50 });
    return {
      id,
      quotationNumber: qNo,
      eventId,
      commissionPercent: pct,
      workerPayoutTotal: calc.workerPayoutTotal,
      crewxCommission: calc.crewxCommissionAmount,
      clientSubtotal: calc.clientSubtotal,
      taxAmount: calc.taxAmount,
      grandTotal: calc.clientGrandTotal,
      advanceAmount: calc.advanceAmount,
      balanceAmount: calc.remainingBalance,
      status,
      lockedAt: new Date(Date.now() - 86400_000 * 3).toISOString(),
    };
  };

  const commissionSnapshots: DemoCommissionSnapshot[] = [
    buildSnap('cs-1', 'QT-2026-CH001', 'e-1', 20, 'approved'),
    buildSnap('cs-2', 'QT-2026-CH002', 'e-2', 18, 'approved'),
    buildSnap('cs-3', 'QT-2026-CH003', 'e-3', 20, 'approved'),
    buildSnap('cs-4', 'QT-2026-BL004', 'e-4', 25, 'sent'),
    buildSnap('cs-5', 'QT-2026-CH005', 'e-5', 30, 'approved'),
    buildSnap('cs-6', 'QT-2026-CH006', 'e-8', 15, 'approved'),
  ];

  const payments: DemoPayment[] = commissionSnapshots
    .filter((s) => s.status === 'approved')
    .map((s, idx) => {
      const ev = events.find((e) => e.id === s.eventId)!;
      const isPaid = ev.status === 'completed';
      return {
        id: `pay-${idx + 1}`,
        eventId: ev.id,
        clientId: ev.clientId,
        quotationNumber: s.quotationNumber,
        type: isPaid ? 'full' : 'advance',
        amountDue: s.grandTotal,
        amountPaid: isPaid ? s.grandTotal : s.advanceAmount,
        status: isPaid ? 'paid' : 'partial_paid',
        mode: 'DEMO_TEST',
        createdAt: s.lockedAt,
      };
    });

  const payouts: DemoPayout[] = bookings.map((b, idx) => {
    const status: DemoPayout['status'] =
      b.status === 'completed'
        ? idx % 2 === 0
          ? 'paid'
          : 'approved'
        : b.attendanceStatus === 'checked_in'
          ? 'processing'
          : 'pending_verification';
    return {
      id: `po-${idx + 1}`,
      bookingId: b.id,
      eventId: b.eventId,
      freelancerId: b.freelancerId,
      amount: b.agreedPayout,
      deductions: 0,
      status,
      reference: status === 'paid' ? `DEMO-POUT-2026-${100 + idx}` : 'PENDING-SETTLEMENT',
      expectedDate: dateOffset(status === 'paid' ? -1 : 2),
      paidAt: status === 'paid' ? new Date(Date.now() - 86400_000).toISOString() : null,
    };
  });

  const tickets: DemoTicket[] = [
    { id: 't-1', ticketNumber: 'TKT-2026-001', createdByName: 'Coromandel Tech Solutions', role: 'client', category: 'client_complaint', priority: 'medium', status: 'in_progress', subject: 'Requesting 2 backup promoters on standby', description: 'Need 2 extra standby promoters for VIP Gate 1 check-in.', assignedTo: 'Priya Dharshini', resolutionNotes: '', createdAt: new Date(Date.now() - 7200_000).toISOString() },
    { id: 't-2', ticketNumber: 'TKT-2026-002', createdByName: 'Divya Lakshmi', role: 'freelancer', category: 'payment_dispute', priority: 'high', status: 'open', subject: 'Check settlement timeline for Chepauk event', description: 'Attendance is verified; checking payout credit ETA.', assignedTo: 'Jagan Ops', resolutionNotes: '', createdAt: new Date(Date.now() - 3600_000 * 5).toISOString() },
    { id: 't-3', ticketNumber: 'TKT-2026-003', createdByName: 'Madras Live Entertainment', role: 'client', category: 'attendance_issue', priority: 'low', status: 'resolved', subject: 'Update Gate 3 reporting time', description: 'Reporting moved 15 minutes earlier for sound check.', assignedTo: 'Jagan Ops', resolutionNotes: 'Notified all assigned crew via dashboard & alert.', createdAt: new Date(Date.now() - 86400_000).toISOString() },
  ];

  const ads: DemoAd[] = [
    { id: 'ad-1', title: 'Chennai Corporate & Wedding Season — Verified Crew in 24 Hours', placement: 'client_home', audience: 'client', startsAt: dateOffset(-5), endsAt: dateOffset(25), impressions: 2840, clicks: 194, isActive: true },
    { id: 'ad-2', title: 'Zero Subscription Fees for Verified Event Crew', placement: 'manpower_home', audience: 'freelancer', startsAt: dateOffset(-5), endsAt: dateOffset(25), impressions: 5120, clicks: 618, isActive: true },
  ];

  const subscriptionPlans: DemoSubscriptionPlan[] = [
    { id: 'sp-1', slug: 'starter', name: 'Starter', priceMonthly: 0, isCustom: false, features: ['Post unlimited events', 'Direct & CREWX-assisted hiring', 'Transparent quotations'], activeSubscribers: 1, isActive: true },
    { id: 'sp-2', slug: 'business', name: 'Business', priceMonthly: 999, isCustom: false, features: ['Priority sourcing SLA', 'Verified company badge', 'GST-ready monthly invoice summary'], activeSubscribers: 1, isActive: true },
    { id: 'sp-3', slug: 'professional', name: 'Professional', priceMonthly: 2499, isCustom: false, features: ['Dedicated account coordinator', 'Multi-city Chennai & Bengaluru staffing', 'On-site replacement SLA'], activeSubscribers: 1, isActive: true },
    { id: 'sp-4', slug: 'enterprise', name: 'Enterprise', priceMonthly: 0, isCustom: true, features: ['Custom negotiated commission bands', 'Dedicated onsite operations lead', 'Custom credit terms'], activeSubscribers: 0, isActive: true },
  ];

  const notifications: DemoNotification[] = [
    { id: 'n-1', role: 'client', title: '12 Promoters Selected', body: 'Coromandel Annual Day: 12 of 20 promoters selected, 8 vacancies remaining.', createdAt: new Date(Date.now() - 1800_000).toISOString(), isRead: false },
    { id: 'n-2', role: 'freelancer', title: 'New High-Pay Event in Chennai', body: 'T. Nagar Smartphone Launch: ₹1,800/shift + food & transport.', createdAt: new Date(Date.now() - 3600_000).toISOString(), isRead: false },
    { id: 'n-3', role: 'operations_manager', title: 'Shortage Alert: Corporate Annual Day', body: '8 promoters & 3 hostesses remaining for e-1.', createdAt: new Date(Date.now() - 5400_000).toISOString(), isRead: false },
    { id: 'n-4', role: 'super_admin', title: 'Demo Mode Active', body: 'All commission rules (10%–40%) and ledger calculations are live locally.', createdAt: new Date(Date.now() - 7200_000).toISOString(), isRead: false },
  ];

  const auditLogs: DemoAuditLog[] = [
    { id: 'al-1', actor: 'jagan.admin@crewx.in', role: 'super_admin', action: 'INITIALIZE_POLICY', entity: 'commission_rules', previousValue: '—', newValue: 'Default 20% (10%–40% bounds)', reason: 'Chennai pilot commercial launch policy', timestamp: new Date(Date.now() - 86400_000 * 5).toISOString() },
    { id: 'al-2', actor: 'finance@crewx.in', role: 'finance_admin', action: 'UPDATE_RULE', entity: 'commission_rules', previousValue: '20%', newValue: '12.5% (Bulk 25+)', reason: 'Approved volume discount for bulk recruitment', timestamp: new Date(Date.now() - 86400_000 * 2).toISOString() },
  ];

  return {
    users,
    clients,
    freelancers,
    events,
    requirements,
    applications,
    bookings,
    commissionRules,
    commissionSnapshots,
    payouts,
    payments,
    tickets,
    ads,
    subscriptionPlans,
    notifications,
    auditLogs,
    settings: {
      defaultCommissionPercent: 20,
      taxPercent: 18,
      advancePercent: 50,
      pilotCities: ['Chennai', 'Bengaluru'],
      paymentProviderMode: 'sandbox_test',
      cancellationFreeHours: 48,
    },
  };
}
