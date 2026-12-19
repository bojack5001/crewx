-- ============================================================================
-- CREWX Platform — Comprehensive Pilot Seed Data (Chennai & Bengaluru)
-- Test Password for all seeded accounts: CrewX@Pilot2026!
-- ============================================================================

DO $$
DECLARE
  v_pw text := crypt('CrewX@Pilot2026!', gen_salt('bf'));

  -- Fixed UUIDs for deterministic references
  u_super_admin uuid := '10000000-0000-0000-0000-000000000001';
  u_finance_admin uuid := '10000000-0000-0000-0000-000000000002';
  u_ops_manager uuid := '10000000-0000-0000-0000-000000000003';
  u_ops_exec uuid := '10000000-0000-0000-0000-000000000004';

  u_client_1 uuid := '20000000-0000-0000-0000-000000000001';
  u_client_2 uuid := '20000000-0000-0000-0000-000000000002';
  u_client_3 uuid := '20000000-0000-0000-0000-000000000003';

  cp_1 uuid := '21000000-0000-0000-0000-000000000001';
  cp_2 uuid := '21000000-0000-0000-0000-000000000002';
  cp_3 uuid := '21000000-0000-0000-0000-000000000003';

  cat_corp uuid;
  cat_music uuid;
  cat_cricket uuid;
  cat_launch uuid;
  cat_expo uuid;

  evt_1 uuid := '40000000-0000-0000-0000-000000000001';
  evt_2 uuid := '40000000-0000-0000-0000-000000000002';
  evt_3 uuid := '40000000-0000-0000-0000-000000000003';
  evt_4 uuid := '40000000-0000-0000-0000-000000000004';

  req_1 uuid := '41000000-0000-0000-0000-000000000001';
  req_2 uuid := '41000000-0000-0000-0000-000000000002';
  req_3 uuid := '41000000-0000-0000-0000-000000000003';
  req_4 uuid := '41000000-0000-0000-0000-000000000004';
  req_5 uuid := '41000000-0000-0000-0000-000000000005';
  req_6 uuid := '41000000-0000-0000-0000-000000000006';

  q_1 uuid := '50000000-0000-0000-0000-000000000001';
  q_2 uuid := '50000000-0000-0000-0000-000000000002';
  q_3 uuid := '50000000-0000-0000-0000-000000000003';

  b_1 uuid := '51000000-0000-0000-0000-000000000001';
  b_2 uuid := '51000000-0000-0000-0000-000000000002';

  pay_1 uuid := '52000000-0000-0000-0000-000000000001';
  pay_2 uuid := '52000000-0000-0000-0000-000000000002';

  bw_1 uuid := '53000000-0000-0000-0000-000000000001';
  bw_2 uuid := '53000000-0000-0000-0000-000000000002';
  bw_3 uuid := '53000000-0000-0000-0000-000000000003';

  rule_def uuid := '60000000-0000-0000-0000-000000000001';
  rule_bulk uuid := '60000000-0000-0000-0000-000000000002';
  rule_hosp uuid := '60000000-0000-0000-0000-000000000003';
  rule_tech uuid := '60000000-0000-0000-0000-000000000004';
  rule_urg uuid := '60000000-0000-0000-0000-000000000005';
  rule_comp uuid := '60000000-0000-0000-0000-000000000006';

  i integer;
  v_fl_user uuid;
  v_fl_prof uuid;
  v_names text[] := ARRAY[
    'Arjun Karthik', 'Divya Lakshmi', 'Praveen Raj', 'Sneha Krishnan', 'Vignesh Babu',
    'Keerthana Devi', 'Surya Narayanan', 'Ananya Sundar', 'Harish Kumar', 'Meenakshi Iyer',
    'Rohan Menon', 'Pooja Nair', 'Karthikeyan S', 'Nandini Rao', 'Sanjay Venkat',
    'Aishwarya Balaji', 'Deepak Sharma', 'Swathi Murugan', 'Naveen Prasad', 'Shruti Hegde'
  ];
  v_skills_pool text[][] := ARRAY[
    ARRAY['Promoter', 'Brand Activation', 'Crowd Management'],
    ARRAY['Hospitality', 'VIP Registration', 'Guest Relations'],
    ARRAY['Stage Technical', 'Audio Visual', 'Lighting'],
    ARRAY['Registration Desk', 'Check-in Scanning', 'Hospitality'],
    ARRAY['Event Volunteer', 'Logistics', 'Crowd Management']
  ];
BEGIN
  -- 1. Seed Staff, Admin, Ops, and Client auth users
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (u_super_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'jagan.admin@crewx.in', crypt('jagan@5001', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Jagan Admin"}', now(), now()),
    (u_finance_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'finance@crewx.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Lakshmi Narayanan"}', now(), now()),
    (u_ops_manager, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'jagan@crewx.in', crypt('jagan@5001', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Jagan"}', now(), now()),
    (u_ops_exec, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ops.exec@crewx.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Priya Dharshini"}', now(), now()),
    (u_client_1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'events@coromandeltech.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ramesh Subramanian","app_role":"client"}', now(), now()),
    (u_client_2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'brand@madraslive.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Kavitha Madhavan","app_role":"client"}', now(), now()),
    (u_client_3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ops@bengaluruexpo.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Siddharth Hegde","app_role":"client"}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  -- Profiles & Roles
  UPDATE public.profiles SET phone = '+919840000001', city = 'Chennai', terms_accepted_at = now() WHERE id = u_super_admin;
  UPDATE public.profiles SET phone = '+919840000002', city = 'Chennai', terms_accepted_at = now() WHERE id = u_finance_admin;
  UPDATE public.profiles SET phone = '+919840000003', city = 'Chennai', terms_accepted_at = now() WHERE id = u_ops_manager;
  UPDATE public.profiles SET phone = '+919840000004', city = 'Chennai', terms_accepted_at = now() WHERE id = u_ops_exec;
  UPDATE public.profiles SET phone = '+919840100001', city = 'Chennai', terms_accepted_at = now() WHERE id = u_client_1;
  UPDATE public.profiles SET phone = '+919840100002', city = 'Chennai', terms_accepted_at = now() WHERE id = u_client_2;
  UPDATE public.profiles SET phone = '+919845100003', city = 'Bengaluru', terms_accepted_at = now() WHERE id = u_client_3;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (u_super_admin, 'super_admin'),
    (u_finance_admin, 'finance_admin'),
    (u_ops_manager, 'operations_manager'),
    (u_ops_exec, 'operations_executive'),
    (u_client_1, 'client'),
    (u_client_2, 'client'),
    (u_client_3, 'client')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Client Profiles
  INSERT INTO public.client_profiles (id, user_id, company_name, company_type, gstin, billing_address, city, state, contact_person, contact_phone, contact_email, verification_status, subscription_tier, rating_avg)
  VALUES
    (cp_1, u_client_1, 'Coromandel Tech Solutions Pvt Ltd', 'Corporate', '33AAACC1234D1Z5', 'TIDEL Park, Taramani, Chennai 600113', 'Chennai', 'Tamil Nadu', 'Ramesh Subramanian', '+919840100001', 'events@coromandeltech.in', 'verified', 'professional', 4.80),
    (cp_2, u_client_2, 'Madras Live Entertainment', 'Event Agency', '33AAACM5678E1Z2', 'Nungambakkam High Rd, Chennai 600034', 'Chennai', 'Tamil Nadu', 'Kavitha Madhavan', '+919840100002', 'brand@madraslive.in', 'verified', 'business', 4.65),
    (cp_3, u_client_3, 'Bengaluru Expo Collective', 'Exhibitions', '29AAACB9999F1Z1', 'Indiranagar 100ft Rd, Bengaluru 560038', 'Bengaluru', 'Karnataka', 'Siddharth Hegde', '+919845100003', 'ops@bengaluruexpo.in', 'pending', 'starter', 4.50)
  ON CONFLICT (id) DO NOTHING;

  -- 2. Seed 20 Freelancers
  FOR i IN 1..20 LOOP
    v_fl_user := ('30000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_fl_prof := ('31000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;

    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    VALUES (
      v_fl_user,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'crew' || i || '@crewx.in',
      v_pw,
      now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('full_name', v_names[i], 'app_role', 'freelancer'),
      now(),
      now()
    )
    ON CONFLICT (id) DO NOTHING;

    UPDATE public.profiles
    SET phone = '+9199402' || lpad(i::text, 5, '0'),
        city = CASE WHEN i <= 15 THEN 'Chennai' ELSE 'Bengaluru' END,
        terms_accepted_at = now()
    WHERE id = v_fl_user;

    INSERT INTO public.user_roles (user_id, role) VALUES (v_fl_user, 'freelancer') ON CONFLICT DO NOTHING;

    INSERT INTO public.freelancer_profiles (
      id, user_id, date_of_birth, current_location, preferred_locations, languages,
      education, experience_years, experience_summary, skills,
      emergency_contact_name, emergency_contact_phone,
      payout_account_holder, payout_bank_name, payout_account_last4, payout_ifsc, payout_upi_id,
      verification_status, onboarding_stage, profile_completion_percent, rating_avg, completed_assignments_count
    ) VALUES (
      v_fl_prof,
      v_fl_user,
      '1999-05-14'::date + (i * 45),
      CASE WHEN i <= 15 THEN 'Chennai' ELSE 'Bengaluru' END,
      CASE WHEN i <= 15 THEN ARRAY['Chennai', 'Bengaluru'] ELSE ARRAY['Bengaluru', 'Chennai'] END,
      CASE WHEN i <= 15 THEN ARRAY['Tamil', 'English'] ELSE ARRAY['Kannada', 'English', 'Hindi'] END,
      'B.Com / Event Management',
      (i % 5) + 1,
      'Experienced event professional across Chennai & Bengaluru corporate, sports, and live entertainment shows.',
      v_skills_pool[((i - 1) % 5) + 1],
      'Family Guardian ' || i,
      '+9198409' || lpad(i::text, 5, '0'),
      v_names[i],
      'HDFC Bank',
      lpad((1000 + i)::text, 4, '0'),
      'HDFC0001234',
      'crew' || i || '@okhdfcbank',
      CASE WHEN i <= 16 THEN 'verified'::public.verification_status WHEN i <= 18 THEN 'under_review'::public.verification_status ELSE 'pending'::public.verification_status END,
      CASE WHEN i <= 16 THEN 'approved' ELSE 'doc_review' END,
      CASE WHEN i <= 16 THEN 100 ELSE 75 END,
      4.50 + ((i % 5) * 0.1),
      CASE WHEN i <= 16 THEN (i % 8) + 2 ELSE 0 END
    )
    ON CONFLICT (id) DO NOTHING;
  END LOOP;

  -- 3. Seed Commission Settings & Configurable Rules (10%-40%)
  INSERT INTO public.commission_settings (default_commission_percent, default_tax_percent, default_advance_percent, reason, approval_status, updated_by, approved_by)
  VALUES (20.00, 18.00, 50.00, 'Initial Chennai pilot default commission configuration', 'approved', u_super_admin, u_super_admin);

  INSERT INTO public.commission_rules (id, name, category, commission_percent, effective_from, reason, approval_status, created_by, approved_by) VALUES
    (rule_def, 'Standard Platform Default', 'default', 20.00, '2026-12-01', 'Standard marketplace rate', 'approved', u_super_admin, u_super_admin),
    (rule_bulk, 'Large Bulk Recruitment (25+ crew)', 'bulk_recruitment', 12.50, '2026-12-01', 'Volume discount tier within 10-15% band', 'approved', u_finance_admin, u_super_admin),
    (rule_hosp, 'Hospitality Staffing Standard', 'hospitality_staffing', 22.00, '2026-12-01', 'Curated hospitality vetting tier', 'approved', u_finance_admin, u_super_admin),
    (rule_tech, 'Technical Crew Staffing', 'technical_staffing', 25.00, '2026-12-01', 'Specialized AV/stage crew tier', 'approved', u_finance_admin, u_super_admin),
    (rule_urg, 'Urgent Turnaround (<48h)', 'urgent_recruitment', 30.00, '2026-12-01', 'Rapid mobilization SLA tier', 'approved', u_finance_admin, u_super_admin),
    (rule_comp, 'Complex CREWX-Assisted Deployment', 'complex_assisted', 35.00, '2026-12-01', 'Full end-to-end onsite supervision tier', 'approved', u_finance_admin, u_super_admin)
  ON CONFLICT (id) DO NOTHING;

  -- 4. Events & Multiple Manpower Requirements
  SELECT id INTO cat_corp FROM public.event_categories WHERE slug = 'corporate_events';
  SELECT id INTO cat_music FROM public.event_categories WHERE slug = 'music_events';
  SELECT id INTO cat_cricket FROM public.event_categories WHERE slug = 'cricket_events';
  SELECT id INTO cat_launch FROM public.event_categories WHERE slug = 'product_launches';
  SELECT id INTO cat_expo FROM public.event_categories WHERE slug = 'exhibitions';

  INSERT INTO public.events (id, client_id, category_id, title, description, city, venue_name, full_address, latitude, longitude, google_maps_url, event_date, start_time, end_time, recruitment_mode, status, is_urgent)
  VALUES
    (evt_1, cp_1, cat_corp, 'Coromandel Corporate Annual Day 2026', 'Full-day corporate conference and awards gala for 1,200 employees.', 'Chennai', 'Chennai Trade Centre', 'Mount Poonamallee High Rd, Nandambakkam, Chennai 600089', 13.0102, 80.1846, 'https://maps.google.com/?q=13.0102,80.1846', CURRENT_DATE + 7, '09:00', '19:00', 'crewx_assisted', 'recruiting', false),
    (evt_2, cp_2, cat_music, 'Marina Sunset Music Festival', 'Live indie & electronic concert along ECR shoreline.', 'Chennai', 'YMCA Grounds Royapettah', 'Royapettah High Rd, Chennai 600014', 13.0524, 80.2610, 'https://maps.google.com/?q=13.0524,80.2610', CURRENT_DATE + 12, '15:00', '23:00', 'direct_selection', 'confirmed', false),
    (evt_3, cp_2, cat_cricket, 'Chepauk T20 Fan Park Activation', 'Interactive brand booths and hospitality lounges for matchday fans.', 'Chennai', 'MA Chidambaram Stadium Precinct', 'Wallajah Rd, Chepauk, Chennai 600005', 13.0628, 80.2793, 'https://maps.google.com/?q=13.0628,80.2793', CURRENT_DATE - 3, '14:00', '22:00', 'crewx_assisted', 'completed', true),
    (evt_4, cp_3, cat_expo, 'Bengaluru Mobility Tech Expo', '3-day EV & mobility product showcase requiring registration & promo crew.', 'Bengaluru', 'BIEC Exhibition Centre', 'Tumkur Rd, Madavara, Bengaluru 562123', 13.0625, 77.4754, 'https://maps.google.com/?q=13.0625,77.4754', CURRENT_DATE + 15, '08:30', '18:30', 'crewx_assisted', 'quotation_sent', false)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.event_requirements (id, event_id, job_role, quantity_required, quantity_filled, required_skills, min_experience_years, languages_required, dress_code, working_hours, break_details, worker_payout_per_person, transport_provided, transport_details, food_provided, food_details, recruitment_mode, status)
  VALUES
    (req_1, evt_1, 'Promoters', 20, 4, ARRAY['Promoter', 'Brand Activation'], 1, ARRAY['Tamil', 'English'], 'Black blazer & formal shoes', 8, '45-min lunch + two 15-min tea breaks', 1200.00, true, 'Shuttle from Guindy Metro', true, 'Breakfast, lunch & evening snacks', 'crewx_assisted', 'open'),
    (req_2, evt_1, 'Hospitality Staff', 10, 2, ARRAY['Hospitality', 'Guest Relations'], 1, ARRAY['English', 'Tamil'], 'CREWX formal hospitality attire', 8, '45-min lunch break', 1500.00, true, 'Shuttle from Guindy Metro', true, 'Full catering included', 'crewx_assisted', 'open'),
    (req_3, evt_1, 'Technical Crew', 4, 1, ARRAY['Stage Technical', 'Audio Visual'], 2, ARRAY['English'], 'All-black crew tee & cargo', 10, 'Staggered 1-hr meal break', 2500.00, false, null, true, 'All meals on site', 'crewx_assisted', 'open'),
    (req_4, evt_2, 'Registration Staff', 8, 2, ARRAY['Registration Desk', 'Check-in Scanning'], 1, ARRAY['English', 'Tamil'], 'Festival branded tee provided', 8, '45-min dinner break', 1400.00, false, null, true, 'Dinner & hydration packs', 'direct_selection', 'open'),
    (req_5, evt_3, 'Brand Promoters', 10, 10, ARRAY['Promoter', 'Crowd Management'], 1, ARRAY['Tamil', 'English'], 'Team jersey provided', 8, '30-min meal break', 2000.00, true, 'Drop after 10:30 PM', true, 'Dinner provided', 'crewx_assisted', 'filled'),
    (req_6, evt_4, 'Expo Ambassadors', 15, 0, ARRAY['Promoter', 'Registration Desk'], 1, ARRAY['English', 'Kannada', 'Hindi'], 'Business formal', 9, '1-hr lunch break', 1600.00, false, null, true, 'Lunch & coffee', 'crewx_assisted', 'open')
  ON CONFLICT (id) DO NOTHING;

  -- 5. Quotations & Immutable Commission Snapshots (covering 10%-40% scenarios)
  INSERT INTO public.quotations (id, event_id, client_id, quotation_number, worker_payout_total, platform_fee_amount, tax_amount, total_amount, advance_amount, remaining_balance, status, approved_at, created_by)
  VALUES
    (q_1, evt_1, cp_1, 'QT-2026-CH001', 49000.00, 9800.00, 1764.00, 60564.00, 30282.00, 30282.00, 'approved', now() - interval '2 days', u_ops_manager),
    (q_2, evt_3, cp_2, 'QT-2026-CH002', 20000.00, 4000.00, 720.00, 24720.00, 12360.00, 12360.00, 'approved', now() - interval '6 days', u_ops_manager),
    (q_3, evt_4, cp_3, 'QT-2026-BL003', 24000.00, 6000.00, 1080.00, 31080.00, 15540.00, 15540.00, 'sent', null, u_ops_manager)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.bookings (id, event_id, client_id, quotation_id, booking_code, status, recruitment_mode, confirmed_at)
  VALUES
    (b_1, evt_1, cp_1, q_1, 'CRX-2026-1001', 'confirmed', 'crewx_assisted', now() - interval '1 day'),
    (b_2, evt_3, cp_2, q_2, 'CRX-2026-1002', 'completed', 'crewx_assisted', now() - interval '5 days')
  ON CONFLICT (id) DO NOTHING;

  -- Immutable commission snapshots
  INSERT INTO public.commission_snapshots (quotation_id, booking_id, event_id, commission_rule_id, commission_percent, worker_payout_total, crewx_commission_amount, client_subtotal, tax_percent, tax_amount, client_grand_total, calculation_basis, is_locked, created_by)
  VALUES
    (q_1, b_1, evt_1, rule_def, 20.00, 49000.00, 9800.00, 58800.00, 18.00, 1764.00, 60564.00, 'worker_payout_total (49000) + 20% crewx_commission (9800) + 18% gst (1764)', true, u_finance_admin),
    (q_2, b_2, evt_3, rule_def, 20.00, 20000.00, 4000.00, 24000.00, 18.00, 720.00, 24720.00, 'worker_payout_total (20000) + 20% crewx_commission (4000) + 18% gst (720)', true, u_finance_admin),
    (q_3, null, evt_4, rule_tech, 25.00, 24000.00, 6000.00, 30000.00, 18.00, 1080.00, 31080.00, 'worker_payout_total (24000) + 25% crewx_commission (6000) + 18% gst (1080)', true, u_finance_admin)
  ON CONFLICT DO NOTHING;

  -- 6. Sample Applications, Booking Workers, Attendance & Payouts
  INSERT INTO public.job_applications (requirement_id, event_id, freelancer_id, status, cover_note)
  VALUES
    (req_1, evt_1, '31000000-0000-0000-0000-000000000001'::uuid, 'selected', 'Worked 12+ corporate trade events in Chennai Trade Centre.'),
    (req_2, evt_1, '31000000-0000-0000-0000-000000000002'::uuid, 'shortlisted', 'Hospitality graduate fluent in English and Tamil.'),
    (req_3, evt_1, '31000000-0000-0000-0000-000000000003'::uuid, 'applied', 'Certified AV and stage lighting technician.'),
    (req_4, evt_2, '31000000-0000-0000-0000-000000000004'::uuid, 'under_review', 'Experienced QR check-in coordinator.')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.booking_workers (id, booking_id, requirement_id, freelancer_id, agreed_worker_payout, status, reporting_location, reporting_time, coordinator_name, coordinator_phone, checkin_otp, confirmed_at)
  VALUES
    (bw_1, b_1, req_1, '31000000-0000-0000-0000-000000000001'::uuid, 1200.00, 'accepted', 'Chennai Trade Centre Gate 2', '08:15', 'Senthil Kumar', '+919840000003', '482910', now()),
    (bw_2, b_2, req_5, '31000000-0000-0000-0000-000000000001'::uuid, 2000.00, 'completed', 'Chepauk Gate 4', '13:15', 'Priya Dharshini', '+919840000004', '119042', now() - interval '4 days'),
    (bw_3, b_2, req_5, '31000000-0000-0000-0000-000000000005'::uuid, 2000.00, 'completed', 'Chepauk Gate 4', '13:15', 'Priya Dharshini', '+919840000004', '774312', now() - interval '4 days')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.attendance_records (booking_worker_id, booking_id, event_id, freelancer_id, status, check_in_at, check_in_method, check_out_at, verified_by, verified_at)
  VALUES
    (bw_1, b_1, evt_1, '31000000-0000-0000-0000-000000000001'::uuid, 'scheduled', null, null, null, null, null),
    (bw_2, b_2, evt_3, '31000000-0000-0000-0000-000000000001'::uuid, 'verified', now() - interval '3 days 8 hours', 'otp', now() - interval '3 days', u_ops_exec, now() - interval '2 days'),
    (bw_3, b_2, evt_3, '31000000-0000-0000-0000-000000000005'::uuid, 'verified', now() - interval '3 days 8 hours', 'otp', now() - interval '3 days', u_ops_exec, now() - interval '2 days')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.event_completion_records (event_id, booking_id, total_assigned, total_verified_present, total_no_shows, completion_notes, verified_by)
  VALUES (evt_3, b_2, 10, 10, 0, 'All 10 promoters completed full shift cleanly.', u_ops_manager)
  ON CONFLICT DO NOTHING;

  -- 7. Payments, Ledger & Payouts
  INSERT INTO public.payments (id, booking_id, quotation_id, client_id, payment_type, amount_due, amount_paid, status)
  VALUES
    (pay_1, b_1, q_1, cp_1, 'advance', 60564.00, 30282.00, 'partial_paid'),
    (pay_2, b_2, q_2, cp_2, 'full', 24720.00, 24720.00, 'paid')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.payment_transactions (payment_id, provider_name, provider_order_id, provider_payment_id, transaction_reference, idempotency_key, amount, status)
  VALUES
    (pay_1, 'sandbox_test', 'sbx_ord_1001', 'sbx_pay_1001', 'CRX-TXN-2026-001', 'idem-seed-001', 30282.00, 'captured'),
    (pay_2, 'sandbox_test', 'sbx_ord_1002', 'sbx_pay_1002', 'CRX-TXN-2026-002', 'idem-seed-002', 24720.00, 'captured')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.financial_ledger (reference_id, entry_type, direction, amount, event_id, booking_id, payment_id, description)
  VALUES
    ('CRX-TXN-2026-002-COLL', 'client_funds_received', 'debit', 24720.00, evt_3, b_2, pay_2, 'Client funds received for Chepauk Fan Park'),
    ('CRX-TXN-2026-002-WPL', 'worker_payout_liability', 'credit', 20000.00, evt_3, b_2, pay_2, 'Worker payout liability (100% protected)'),
    ('CRX-TXN-2026-002-REV', 'crewx_platform_revenue', 'credit', 4000.00, evt_3, b_2, pay_2, 'CREWX 20% commission revenue'),
    ('CRX-TXN-2026-002-TAX', 'tax_liability', 'credit', 720.00, evt_3, b_2, pay_2, '18% GST on platform commission')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.invoices (invoice_number, client_id, booking_id, quotation_id, subtotal_amount, tax_amount, total_amount, status)
  VALUES
    ('INV-2026-0001', cp_2, b_2, q_2, 24000.00, 720.00, 24720.00, 'paid'),
    ('INV-2026-0002', cp_1, b_1, q_1, 58800.00, 1764.00, 60564.00, 'partially_paid')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.worker_payouts (booking_worker_id, booking_id, event_id, freelancer_id, gross_amount, deductions_amount, net_payout_amount, status, provider_name, transaction_reference, idempotency_key, verified_by, approved_by, paid_at)
  VALUES
    (bw_2, b_2, evt_3, '31000000-0000-0000-0000-000000000001'::uuid, 2000.00, 0.00, 2000.00, 'paid', 'sandbox_test', 'POUT-2026-001', 'pout-seed-001', u_ops_exec, u_finance_admin, now() - interval '1 day'),
    (bw_3, b_2, evt_3, '31000000-0000-0000-0000-000000000005'::uuid, 2000.00, 0.00, 2000.00, 'approved', 'sandbox_test', null, 'pout-seed-002', u_ops_exec, u_finance_admin, null)
  ON CONFLICT DO NOTHING;

  -- 8. Ads, Support Tickets, Notifications, Reviews
  INSERT INTO public.advertisements (title, banner_url, target_url, placement, target_audience, starts_at, ends_at, impressions_count, clicks_count, is_active, created_by)
  VALUES
    ('Chennai Mega Wedding Season — Book Verified Hospitality Crew', 'https://placehold.co/1200x400/111111/FF6B2C?text=CREWX+Chennai+Events', 'https://crewx.in/events', 'client_home', 'client', now() - interval '5 days', now() + interval '25 days', 1420, 96, true, u_super_admin),
    ('Zero Subscription Fees for Verified Event Crew', 'https://placehold.co/1200x400/FF6B2C/FFFFFF?text=EVERY+EVENT+EVERY+CREW', 'https://crewx.in/crew', 'manpower_home', 'freelancer', now() - interval '5 days', now() + interval '25 days', 3890, 412, true, u_super_admin);

  INSERT INTO public.support_tickets (ticket_number, created_by, assigned_to, category, priority, status, subject, description, event_id)
  VALUES
    ('TKT-2026-001', u_client_1, u_ops_exec, 'client_complaint', 'medium', 'in_progress', 'Need 2 backup promoters on standby', 'Requesting two standby promoters for Gate 1 VIP check-in.', evt_1),
    ('TKT-2026-002', '30000000-0000-0000-0000-000000000005'::uuid, u_ops_manager, 'payment_issue', 'high', 'open', 'Payout bank settlement ETA check', 'Chepauk event attendance verified; checking payout release timeline.', evt_3)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.notifications (user_id, title, body, type, reference_type, reference_id)
  VALUES
    (u_client_1, '4 Promoters Shortlisted', 'Operations shortlisted 4 verified promoters for Coromandel Annual Day.', 'worker_selected', 'event', evt_1),
    ('30000000-0000-0000-0000-000000000001'::uuid, 'Payout Completed', '₹2,000 for Chepauk T20 Fan Park has been settled (Ref: POUT-2026-001).', 'payout_completed', 'event', evt_3);

  INSERT INTO public.reviews (booking_id, event_id, reviewer_id, reviewee_id, reviewer_role, rating, comment)
  VALUES
    (b_2, evt_3, u_client_2, '30000000-0000-0000-0000-000000000001'::uuid, 'client', 5, 'Punctual, energetic crowd handling throughout the match.'),
    (b_2, evt_3, '30000000-0000-0000-0000-000000000001'::uuid, u_client_2, 'freelancer', 5, 'Clear reporting instructions, great food & prompt payout.')
  ON CONFLICT DO NOTHING;
END $$;
