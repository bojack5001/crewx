import Link from 'next/link';
import { ShieldCheck, FileText, Mail, ArrowRight } from 'lucide-react';
import { PublicShell } from './shells';

const EFFECTIVE_DATE = 'December 20, 2026';

function LegalSection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5 pt-6 border-t border-gray-100 first:pt-0 first:border-t-0">
      <h2 className="text-lg font-black text-[#111111] flex items-baseline gap-2">
        <span className="text-[#FF6B2C] text-sm font-black">{number}.</span>
        {title}
      </h2>
      <div className="text-sm text-gray-700 leading-relaxed space-y-2.5">{children}</div>
    </section>
  );
}

export function PrivacyPolicyContent() {
  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-10 space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 pb-6 border-b border-gray-200">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FF6B2C] text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              CREWX Legal
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[#111111] tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-sm text-gray-600">
              Effective Date: <strong className="text-[#111111]">{EFFECTIVE_DATE}</strong> · Applies to{' '}
              <span className="font-semibold">crewx-app.vercel.app</span>, the CREWX Client Portal,
              CREWX Manpower Portal, Operations &amp; Admin Dashboards, and CREWX mobile applications.
            </p>
            <p className="text-xs text-gray-500">
              This policy explains what information CREWX collects, how we store and use it using
              Supabase infrastructure, how Google Sign-In data is handled, and how you can request
              access to or deletion of your data.
            </p>
          </div>

          <div className="space-y-6">
            <LegalSection number="1" title="Who We Are">
              <p>
                <strong>CREWX</strong> (&ldquo;EVERY EVENT. EVERY CREW.&rdquo;) is an independent
                event workforce marketplace launching in Chennai, Tamil Nadu, India, connecting event
                organisers and businesses (&ldquo;Clients&rdquo;) with freelance event professionals
                (&ldquo;Event Crew&rdquo; or &ldquo;Manpower&rdquo;).
              </p>
            </LegalSection>

            <LegalSection number="2" title="Information We Collect">
              <p>Depending on how you use CREWX, we may collect the following categories of data:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Account Information:</strong> Full name, email address, mobile number, city,
                  encrypted authentication credentials (managed by Supabase Auth; CREWX never stores
                  plain-text passwords), role (Client, Freelancer/Event Crew, or authorised internal
                  staff), and terms acceptance timestamp.
                </li>
                <li>
                  <strong>Client / Organisation Information:</strong> Company or organiser name,
                  business type, GSTIN or registration details (if voluntarily provided), billing
                  address, event details, staffing requirements, contact person information, and
                  optional company verification documents.
                </li>
                <li>
                  <strong>Event Crew / Manpower Profile Information:</strong> Profile photo, date of
                  birth (where required for role eligibility), voluntarily supplied gender (optional),
                  city and preferred work locations, languages spoken, education, experience, skills,
                  availability dates, emergency contact details, and optional identity verification
                  documents.
                </li>
                <li>
                  <strong>Payout &amp; Transaction Information:</strong> Account holder name, bank
                  name, IFSC code, last 4 digits or UPI ID required for worker payouts, quotations,
                  commission snapshots, payment statuses, and payout references.
                </li>
                <li>
                  <strong>Operational &amp; Support Data:</strong> Job applications, shortlist
                  decisions, confirmed bookings, check-in/check-out attendance timestamps, ratings,
                  reviews, notifications, and support ticket messages.
                </li>
                <li>
                  <strong>Technical &amp; Session Data:</strong> Basic browser/device metadata and
                  authentication session cookies needed strictly to keep you signed in securely and
                  prevent unauthorised access.
                </li>
              </ul>
            </LegalSection>

            <LegalSection number="3" title="Google Sign-In &amp; Third-Party OAuth">
              <p>
                If Google Sign-In is enabled and you choose &ldquo;Continue with Google&rdquo;, CREWX
                requests only basic identity information from your Google account (such as your name,
                email address, email verification status, and profile picture URL) through Supabase
                Authentication.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>We use this information solely to authenticate your account and create or link your CREWX profile.</li>
                <li>We do <strong>not</strong> access your Gmail messages, Google Drive files, contacts, or calendar.</li>
                <li>We do <strong>not</strong> sell or share Google user data with advertisers or data brokers.</li>
                <li>
                  You can revoke CREWX&apos;s access to your Google account at any time from your
                  Google Account permissions settings.
                </li>
              </ul>
            </LegalSection>

            <LegalSection number="4" title="How We Use Your Information">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Creating, authenticating, and protecting your CREWX account and role-based access.</li>
                <li>Matching Clients with eligible Event Crew and managing job applications, shortlists, and bookings.</li>
                <li>Verifying profiles, identities, and company information where required for marketplace trust and safety.</li>
                <li>Calculating transparent quotations, tracking attendance, and recording payments and worker payouts.</li>
                <li>Sending essential transactional communications (email confirmation, password reset, booking updates, and support replies).</li>
                <li>Maintaining security, audit logs, and preventing fraud or duplicate/abusive accounts.</li>
              </ul>
            </LegalSection>

            <LegalSection number="5" title="Data Storage, Supabase Infrastructure &amp; Security">
              <p>
                CREWX uses <strong>Supabase</strong> (PostgreSQL database, Authentication, Storage,
                and Realtime) to store and process platform data, and <strong>Vercel</strong> to host
                the web application.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Database Access Controls:</strong> Sensitive tables use PostgreSQL Row
                  Level Security (RLS) so users can only access records permitted for their authorised
                  role.
                </li>
                <li>
                  <strong>Private Document Storage:</strong> Identity and company verification
                  documents are intended to be stored in private Supabase Storage buckets and accessed
                  only through short-lived signed URLs by authorised personnel.
                </li>
                <li>
                  <strong>No Plain-Text Passwords:</strong> Authentication and password hashing are
                  handled directly by Supabase Auth. Service-role credentials are never exposed in
                  browser code.
                </li>
                <li>
                  <strong>Honest Security Notice:</strong> While we apply standard technical and
                  access controls, no online service can guarantee 100% immunity from security
                  incidents. Please protect your login credentials and report suspected issues promptly.
                </li>
              </ul>
            </LegalSection>

            <LegalSection number="6" title="How We Share Information">
              <p>We do <strong>not</strong> sell your personal data. We share information only as needed to operate the marketplace:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Between Clients and Event Crew:</strong> For recruitment and active bookings,
                  Clients may view relevant professional profile details (skills, experience, city,
                  verification status, and ratings). Clients do <strong>not</strong> receive Event
                  Crew&apos;s private bank details, identity document files, date of birth, or
                  emergency contact details.
                </li>
                <li>
                  <strong>Authorised CREWX Operations &amp; Admin Staff:</strong> Internal staff may
                  access data strictly necessary for recruitment coordination, verification review,
                  attendance checks, payout processing, and dispute resolution.
                </li>
                <li>
                  <strong>Infrastructure &amp; Service Providers:</strong> Hosting (Vercel), backend
                  database/auth/storage (Supabase), configured email/SMTP delivery providers, and
                  configured payment providers when live payments are enabled.
                </li>
                <li>
                  <strong>Legal Requirements:</strong> When required to comply with applicable Indian
                  law, court orders, or lawful government requests.
                </li>
              </ul>
            </LegalSection>

            <LegalSection number="7" title="Data Retention">
              <p>
                We retain your account and profile data for as long as your account remains active or
                as needed to provide the service. Records tied to completed bookings, quotations,
                invoices, payouts, and audit logs may be retained for a reasonable period afterward
                to satisfy accounting, tax, legal, and dispute-resolution obligations under applicable
                law.
              </p>
            </LegalSection>

            <LegalSection number="8" title="Account &amp; Data Deletion Requests">
              <p>
                You may request updates to your personal details, a copy of your account data, or
                deletion of your account and associated personal information (subject to legally
                required financial and audit record retention).
              </p>
              <p>
                To request account or data deletion, contact CREWX support through the{' '}
                <Link href="/contact" className="text-[#FF6B2C] font-bold hover:underline">
                  Contact page
                </Link>{' '}
                from your registered email address so we can verify ownership before processing the
                request.
              </p>
            </LegalSection>

            <LegalSection number="9" title="Updates to This Policy">
              <p>
                We may update this Privacy Policy as CREWX adds new features, payment providers, or
                geographic regions. The effective date at the top of this page reflects the most
                recent revision.
              </p>
            </LegalSection>

            <LegalSection number="10" title="Contact Us">
              <p>
                If you have questions about this Privacy Policy or how your data is handled, reach us
                via our{' '}
                <Link href="/contact" className="inline-flex items-center gap-1 text-[#FF6B2C] font-bold hover:underline">
                  <Mail className="w-3.5 h-3.5" />
                  Contact &amp; Support page
                </Link>
                .
              </p>
            </LegalSection>
          </div>

          <div className="pt-6 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <Link
              href="/terms"
              className="inline-flex items-center gap-1 font-bold text-[#111111] hover:text-[#FF6B2C]"
            >
              Read Terms of Service <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/" className="font-semibold text-gray-500 hover:text-[#111111]">
              ← Back to CREWX Home
            </Link>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}

export function TermsOfServiceContent() {
  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-10 space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 pb-6 border-b border-gray-200">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FF6B2C] text-[11px] font-bold uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5" />
              CREWX Legal
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[#111111] tracking-tight">
              Terms of Service
            </h1>
            <p className="text-sm text-gray-600">
              Effective Date: <strong className="text-[#111111]">{EFFECTIVE_DATE}</strong> · These
              Terms govern access to and use of the CREWX event workforce marketplace.
            </p>
            <p className="text-xs text-gray-500">
              By creating an account, posting an event requirement, applying for an assignment, or
              otherwise using CREWX, you agree to these Terms and our{' '}
              <Link href="/privacy" className="text-[#FF6B2C] font-semibold hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          <div className="space-y-6">
            <LegalSection number="1" title="Role of the Platform">
              <p>
                CREWX operates an online marketplace connecting event organisers and businesses
                (&ldquo;Clients&rdquo;) with independent freelance event professionals (&ldquo;Event
                Crew&rdquo; or &ldquo;Manpower&rdquo;). Unless explicitly agreed otherwise in a
                separate written contract, Event Crew act as independent service providers rather
                than employees of CREWX.
              </p>
            </LegalSection>

            <LegalSection number="2" title="Accounts, Eligibility &amp; Verification">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>You must provide accurate, complete, and up-to-date registration details and keep your login credentials confidential.</li>
                <li>Public registration is available only for Client and Event Crew accounts. Users must not attempt to gain unauthorised access to Operations or Admin portals.</li>
                <li>CREWX may request identity, profile, or company verification documents to help maintain marketplace safety and reserve the right to approve, reject, or suspend accounts that fail verification or violate these Terms.</li>
                <li>Event Crew are not charged a mandatory registration or subscription fee to browse or apply for genuine job opportunities during the initial launch phase.</li>
              </ul>
            </LegalSection>

            <LegalSection number="3" title="Client Responsibilities">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Provide accurate event dates, venue addresses, shift durations, role descriptions, dress code, food/transport/accommodation terms, and reporting contacts before confirming bookings.</li>
                <li>Specify lawful, job-related role requirements only. Discrimination, harassment, unsafe working conditions, or unpermitted regulated work requests are strictly prohibited.</li>
                <li>Confirm quotations and pay agreed amounts (worker payout total, disclosed CREWX service commission, and any applicable taxes or separately disclosed charges) according to the agreed payment terms.</li>
                <li>Facilitate fair, timely attendance recording and treat Event Crew with professionalism and respect on site.</li>
              </ul>
            </LegalSection>

            <LegalSection number="4" title="Event Crew (Manpower) Responsibilities">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Maintain honest profile details, skills, experience, availability dates, and valid payout information.</li>
                <li>Apply only to shifts you intend to fulfil and avoid accepting overlapping bookings.</li>
                <li>Arrive on time at the designated reporting location, follow reasonable event instructions and dress code guidelines, and complete check-in/check-out attendance verification accurately.</li>
                <li>Notify CREWX Operations or the event coordinator as early as possible if an emergency prevents attendance.</li>
                <li>Do not engage in misconduct, impersonation, falsified attendance, or abusive behaviour at client venues.</li>
              </ul>
            </LegalSection>

            <LegalSection number="5" title="Bookings &amp; Recruitment Modes">
              <p>
                Events may support multiple manpower roles under one event record using either{' '}
                <strong>Direct Recruitment</strong> (Client reviews applications, shortlists, and
                selects candidates) or <strong>CREWX Assisted Recruitment</strong> (CREWX Operations
                coordinates candidate sourcing and shortlisting for Client review).
              </p>
              <p>
                A booking is considered confirmed only after candidate selection and offer acceptance
                are recorded on the platform. Submission of an application does not guarantee
                selection.
              </p>
            </LegalSection>

            <LegalSection number="6" title="Pricing, Platform Commission &amp; Payments">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Transparent Worker Payouts:</strong> CREWX does <strong>not</strong>{' '}
                  secretly deduct platform commission from a worker&apos;s agreed payout.
                </li>
                <li>
                  <strong>Client Quotation Calculation:</strong> CREWX charges Clients a disclosed
                  service/platform commission (configured within a 10%–40% range depending on role,
                  volume, urgency, and recruitment complexity) calculated on top of the agreed worker
                  payout total. Applicable taxes and separately disclosed charges are shown
                  independently before confirmation.
                </li>
                <li>
                  <strong>Locked Snapshots:</strong> Once a quotation is approved or a booking is
                  confirmed, its applied commission percentage and pricing basis are locked and will
                  not be silently altered by later platform setting changes.
                </li>
                <li>
                  <strong>Payment Integration Notice:</strong> Where a live third-party payment
                  gateway is not yet active for an assignment, payment records are clearly labelled
                  and handled only through approved, authorised settlement arrangements.
                </li>
              </ul>
            </LegalSection>

            <LegalSection number="7" title="Cancellations &amp; Replacements">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Event Crew may withdraw applications before a booking offer is confirmed.</li>
                <li>Clients may request cancellations or replacement workers through the platform. Eligibility for refunds, partial charges, or replacement sourcing depends on timing, attendance status, and any assignment-specific cancellation terms disclosed on the quotation.</li>
                <li>Repeated last-minute no-shows or unexcused cancellations by Event Crew or Clients may result in reduced standing or account suspension.</li>
              </ul>
            </LegalSection>

            <LegalSection number="8" title="Worker Payouts">
              <p>
                Worker payouts become eligible for processing after assignment completion and
                attendance verification by authorised personnel. Payouts are tracked with status
                indicators (Pending Verification, Approved, Processing, Paid, Failed, On Hold, or
                Disputed). A payout is marked as Paid only after payment-provider confirmation or
                authorised verified settlement.
              </p>
            </LegalSection>

            <LegalSection number="9" title="Disputes, Complaints &amp; Support">
              <p>
                Clients and Event Crew may report attendance discrepancies, payment issues,
                misconduct, or booking disputes through the in-app Support module or the{' '}
                <Link href="/contact" className="text-[#FF6B2C] font-bold hover:underline">
                  Contact page
                </Link>
                . CREWX Operations reviews operational disputes and may escalate unresolved payment,
                safety, or policy matters to authorised Admin staff.
              </p>
              <p>
                During an active good-faith dispute, affected payouts or refunds may be placed on
                temporary hold until verification is completed.
              </p>
            </LegalSection>

            <LegalSection number="10" title="Prohibited Conduct &amp; Limitation of Liability">
              <ul className="list-disc pl-5 space-y-1.5">
                <li>You must not scrape, reverse engineer, disrupt, or misuse the platform, upload malicious files, submit false verification documents, or attempt unauthorised access to other users&apos; accounts or data.</li>
                <li>To the maximum extent permitted by applicable law, CREWX is not liable for indirect, incidental, or consequential damages arising from third-party event cancellations, force majeure events, or user misconduct outside our direct control.</li>
              </ul>
            </LegalSection>

            <LegalSection number="11" title="Governing Law &amp; Changes">
              <p>
                These Terms are governed by the laws of India. Disputes that cannot be resolved
                amicably through CREWX support will be subject to the jurisdiction of competent
                courts in Chennai, Tamil Nadu, India. We may update these Terms from time to time,
                and continued use after an update indicates acceptance of the revised Terms.
              </p>
            </LegalSection>
          </div>

          <div className="pt-6 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <Link
              href="/privacy"
              className="inline-flex items-center gap-1 font-bold text-[#111111] hover:text-[#FF6B2C]"
            >
              Read Privacy Policy <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/" className="font-semibold text-gray-500 hover:text-[#111111]">
              ← Back to CREWX Home
            </Link>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
