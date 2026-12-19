-- ============================================================================
-- CREWX Platform — Migration 0002: Events, Recruitment, Bookings & Attendance
-- ============================================================================

DO $$ BEGIN
  CREATE TYPE public.recruitment_mode AS ENUM ('direct_selection', 'crewx_assisted');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.event_status AS ENUM (
    'draft',
    'pending_quotation',
    'quotation_sent',
    'confirmed',
    'recruiting',
    'in_progress',
    'completed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM (
    'applied',
    'under_review',
    'shortlisted',
    'selected',
    'rejected',
    'withdrawn'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.booking_status AS ENUM (
    'pending_confirmation',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.booking_worker_status AS ENUM (
    'offered',
    'accepted',
    'declined',
    'checked_in',
    'checked_out',
    'completed',
    'no_show',
    'replaced',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.attendance_status AS ENUM (
    'scheduled',
    'checked_in',
    'late',
    'absent',
    'checked_out',
    'verified',
    'discrepancy'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 9. event_categories (16 canonical categories)
CREATE TABLE IF NOT EXISTS public.event_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.event_categories (slug, name, display_order) VALUES
  ('corporate_events', 'Corporate Events', 1),
  ('weddings', 'Weddings', 2),
  ('music_events', 'Music Events', 3),
  ('dance_events', 'Dance Events', 4),
  ('comedy_shows', 'Comedy Shows', 5),
  ('sports_events', 'Sports Events', 6),
  ('cricket_events', 'Cricket Events', 7),
  ('football_events', 'Football Events', 8),
  ('college_events', 'College Events', 9),
  ('exhibitions', 'Exhibitions', 10),
  ('brand_promotions', 'Brand Promotions', 11),
  ('product_launches', 'Product Launches', 12),
  ('gaming_events', 'Gaming Events', 13),
  ('indoor_events', 'Indoor Events', 14),
  ('outdoor_events', 'Outdoor Events', 15),
  ('other_events', 'Other Events', 16)
ON CONFLICT (slug) DO NOTHING;

-- 10. events
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.event_categories(id),
  title text NOT NULL,
  description text,
  city text NOT NULL DEFAULT 'Chennai',
  venue_name text NOT NULL,
  full_address text NOT NULL,
  latitude numeric(10,7),
  longitude numeric(10,7),
  google_maps_url text,
  event_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  poster_url text,
  client_instructions text,
  recruitment_mode public.recruitment_mode NOT NULL DEFAULT 'crewx_assisted',
  status public.event_status NOT NULL DEFAULT 'draft',
  is_urgent boolean NOT NULL DEFAULT false,
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_client ON public.events(client_id);
CREATE INDEX IF NOT EXISTS idx_events_city_date ON public.events(city, event_date);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);

-- 11. event_requirements (1 event -> many manpower requirements)
CREATE TABLE IF NOT EXISTS public.event_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  job_role text NOT NULL,
  quantity_required integer NOT NULL CHECK (quantity_required > 0),
  quantity_filled integer NOT NULL DEFAULT 0 CHECK (quantity_filled >= 0),
  gender_eligibility text DEFAULT 'any' CHECK (gender_eligibility IN ('any', 'female_only', 'male_only')),
  gender_justification text,
  required_skills text[] NOT NULL DEFAULT ARRAY[]::text[],
  min_experience_years numeric(4,1) NOT NULL DEFAULT 0.0,
  languages_required text[] NOT NULL DEFAULT ARRAY[]::text[],
  min_age integer CHECK (min_age IS NULL OR min_age >= 18),
  max_age integer CHECK (max_age IS NULL OR max_age <= 70),
  dress_code text,
  working_hours numeric(4,1) NOT NULL CHECK (working_hours > 0 AND working_hours <= 24),
  break_details text,
  worker_payout_per_person numeric(12,2) NOT NULL CHECK (worker_payout_per_person > 0),
  transport_provided boolean NOT NULL DEFAULT false,
  transport_details text,
  food_provided boolean NOT NULL DEFAULT false,
  food_details text,
  accommodation_provided boolean NOT NULL DEFAULT false,
  accommodation_details text,
  special_instructions text,
  recruitment_mode public.recruitment_mode NOT NULL DEFAULT 'crewx_assisted',
  application_deadline timestamptz,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'shortlisting', 'filled', 'closed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_gender_justification CHECK (
    gender_eligibility = 'any' OR (gender_justification IS NOT NULL AND char_length(trim(gender_justification)) >= 10)
  )
);

CREATE INDEX IF NOT EXISTS idx_event_req_event ON public.event_requirements(event_id);
CREATE INDEX IF NOT EXISTS idx_event_req_status ON public.event_requirements(status);

-- 12. job_applications (1 requirement -> many applications; 1 worker -> many applications)
CREATE TABLE IF NOT EXISTS public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id uuid NOT NULL REFERENCES public.event_requirements(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  status public.application_status NOT NULL DEFAULT 'applied',
  cover_note text,
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requirement_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_job_apps_freelancer ON public.job_applications(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_job_apps_requirement ON public.job_applications(requirement_id);
CREATE INDEX IF NOT EXISTS idx_job_apps_status ON public.job_applications(status);

-- 13. shortlists
CREATE TABLE IF NOT EXISTS public.shortlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id uuid NOT NULL REFERENCES public.event_requirements(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  shortlisted_by uuid NOT NULL REFERENCES public.profiles(id),
  notes text,
  client_approved boolean,
  client_reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requirement_id, freelancer_id)
);

-- 14. bookings (1 event -> many bookings; quotation_id linked in migration 0003)
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  quotation_id uuid,
  booking_code text NOT NULL UNIQUE,
  status public.booking_status NOT NULL DEFAULT 'pending_confirmation',
  recruitment_mode public.recruitment_mode NOT NULL,
  cancellation_reason text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_event ON public.bookings(event_id);
CREATE INDEX IF NOT EXISTS idx_bookings_client ON public.bookings(client_id);

-- 15. booking_workers (1 booking -> many workers; 1 worker -> many bookings)
CREATE TABLE IF NOT EXISTS public.booking_workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  requirement_id uuid NOT NULL REFERENCES public.event_requirements(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  agreed_worker_payout numeric(12,2) NOT NULL CHECK (agreed_worker_payout > 0),
  status public.booking_worker_status NOT NULL DEFAULT 'offered',
  reporting_location text,
  reporting_time time,
  coordinator_name text,
  coordinator_phone text,
  checkin_otp text DEFAULT lpad((floor(random() * 1000000))::int::text, 6, '0'),
  replacement_requested boolean NOT NULL DEFAULT false,
  replacement_reason text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id, requirement_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_booking_workers_freelancer ON public.booking_workers(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_booking_workers_booking ON public.booking_workers(booking_id);

-- 16. worker_availability
CREATE TABLE IF NOT EXISTS public.worker_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  available_date date NOT NULL,
  is_available boolean NOT NULL DEFAULT true,
  start_time time NOT NULL DEFAULT '00:00',
  end_time time NOT NULL DEFAULT '23:59',
  preferred_city text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (freelancer_id, available_date)
);

-- 17. attendance_records
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_worker_id uuid NOT NULL UNIQUE REFERENCES public.booking_workers(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  status public.attendance_status NOT NULL DEFAULT 'scheduled',
  check_in_at timestamptz,
  check_in_method text CHECK (check_in_method IN ('otp', 'qr', 'ops_manual')),
  check_in_lat numeric(10,7),
  check_in_lng numeric(10,7),
  check_out_at timestamptz,
  verified_by uuid REFERENCES public.profiles(id),
  verified_at timestamptz,
  discrepancy_notes text,
  correction_requested boolean NOT NULL DEFAULT false,
  correction_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attendance_event ON public.attendance_records(event_id);
CREATE INDEX IF NOT EXISTS idx_attendance_freelancer ON public.attendance_records(freelancer_id);

-- 18. event_completion_records
CREATE TABLE IF NOT EXISTS public.event_completion_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  total_assigned integer NOT NULL DEFAULT 0,
  total_verified_present integer NOT NULL DEFAULT 0,
  total_no_shows integer NOT NULL DEFAULT 0,
  completion_notes text,
  verified_by uuid NOT NULL REFERENCES public.profiles(id),
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Prevent overlapping confirmed/accepted worker assignments on the same event date & time
CREATE OR REPLACE FUNCTION public.prevent_worker_booking_overlap()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  new_date date;
  new_start time;
  new_end time;
BEGIN
  IF NEW.status NOT IN ('accepted', 'checked_in', 'checked_out', 'completed') THEN
    RETURN NEW;
  END IF;

  SELECT e.event_date, e.start_time, e.end_time
  INTO new_date, new_start, new_end
  FROM public.bookings b
  JOIN public.events e ON e.id = b.event_id
  WHERE b.id = NEW.booking_id;

  IF EXISTS (
    SELECT 1
    FROM public.booking_workers bw
    JOIN public.bookings b ON b.id = bw.booking_id
    JOIN public.events e ON e.id = b.event_id
    WHERE bw.freelancer_id = NEW.freelancer_id
      AND bw.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND bw.status IN ('accepted', 'checked_in', 'checked_out', 'completed')
      AND e.event_date = new_date
      AND e.start_time < new_end
      AND new_start < e.end_time
  ) THEN
    RAISE EXCEPTION 'Worker already has an overlapping confirmed booking on % between % and %', new_date, new_start, new_end;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_worker_overlap
  BEFORE INSERT OR UPDATE ON public.booking_workers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_worker_booking_overlap();

-- Triggers for updated_at
CREATE TRIGGER trg_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_event_req_updated_at BEFORE UPDATE ON public.event_requirements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_job_apps_updated_at BEFORE UPDATE ON public.job_applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_booking_workers_updated_at BEFORE UPDATE ON public.booking_workers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_worker_avail_updated_at BEFORE UPDATE ON public.worker_availability FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_attendance_updated_at BEFORE UPDATE ON public.attendance_records FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
