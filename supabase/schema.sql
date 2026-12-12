-- ============================================================================
-- SkillsXchange — Supabase PostgreSQL Schema & Initial Seed Script
-- ============================================================================
-- Backend Architecture: 100% Supabase (PostgreSQL + PostgREST + Auth)
--
-- How to run:
-- 1. Open your Supabase Dashboard -> SQL Editor -> New Query
-- 2. Paste this entire SQL file and click "Run"
-- 3. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Departments
CREATE TABLE IF NOT EXISTS public.departments (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Skill Categories
CREATE TABLE IF NOT EXISTS public.skill_categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    icon_name VARCHAR(50) DEFAULT 'code',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Skills Catalog
CREATE TABLE IF NOT EXISTS public.skills (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES public.skill_categories(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    approved BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Users
CREATE TABLE IF NOT EXISTS public.users (
    id BIGSERIAL PRIMARY KEY,
    auth_uid UUID UNIQUE,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'ROLE_STUDENT',
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Student Profiles
CREATE TABLE IF NOT EXISTS public.student_profiles (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    department_id BIGINT REFERENCES public.departments(id) ON DELETE SET NULL,
    graduation_year INT,
    headline VARCHAR(160),
    occupation VARCHAR(120),
    organization VARCHAR(120),
    city VARCHAR(80),
    country VARCHAR(80),
    languages_spoken VARCHAR(180),
    bio TEXT,
    avatar_url TEXT,
    portfolio_url TEXT,
    preferred_learning_mode VARCHAR(30) NOT NULL DEFAULT 'HYBRID',
    average_rating NUMERIC(3,2) NOT NULL DEFAULT 5.00,
    total_reviews_count INT NOT NULL DEFAULT 0,
    total_sessions_completed INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Teach Skills
CREATE TABLE IF NOT EXISTS public.teach_skills (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    skill_id BIGINT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
    proficiency_level VARCHAR(30) NOT NULL DEFAULT 'INTERMEDIATE',
    experience_months INT NOT NULL DEFAULT 6,
    proof_description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, skill_id)
);

-- 7. Learn Skills
CREATE TABLE IF NOT EXISTS public.learn_skills (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    skill_id BIGINT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
    target_proficiency_level VARCHAR(30) NOT NULL DEFAULT 'INTERMEDIATE',
    priority VARCHAR(30) NOT NULL DEFAULT 'MEDIUM',
    learning_goal_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, skill_id)
);

-- 8. Availability Slots
CREATE TABLE IF NOT EXISTS public.availability_slots (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    day_of_week VARCHAR(20) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL
);

-- 9. Swap Requests
CREATE TABLE IF NOT EXISTS public.swap_requests (
    id BIGSERIAL PRIMARY KEY,
    sender_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    receiver_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    offered_skill_id BIGINT REFERENCES public.skills(id) ON DELETE SET NULL,
    requested_skill_id BIGINT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
    proposed_mode VARCHAR(30) NOT NULL DEFAULT 'ONLINE',
    message TEXT,
    rejection_reason TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Skill Sessions
CREATE TABLE IF NOT EXISTS public.skill_sessions (
    id BIGSERIAL PRIMARY KEY,
    swap_request_id BIGINT REFERENCES public.swap_requests(id) ON DELETE SET NULL,
    teacher_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    learner_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    skill_id BIGINT NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 60,
    mode VARCHAR(20) NOT NULL DEFAULT 'ONLINE',
    venue_or_link TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    review_submitted_by_learner BOOLEAN NOT NULL DEFAULT FALSE,
    review_submitted_by_teacher BOOLEAN NOT NULL DEFAULT FALSE,
    cancellation_reason TEXT,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Credit Wallets & Transactions
CREATE TABLE IF NOT EXISTS public.credit_wallets (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    balance INT NOT NULL DEFAULT 3,
    escrow_balance INT NOT NULL DEFAULT 0,
    lifetime_earned INT NOT NULL DEFAULT 3,
    lifetime_spent INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.credit_transactions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    reference_session_id BIGINT REFERENCES public.skill_sessions(id) ON DELETE SET NULL,
    transaction_type VARCHAR(30) NOT NULL,
    amount INT NOT NULL,
    balance_after INT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Reviews
CREATE TABLE IF NOT EXISTS public.reviews (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES public.skill_sessions(id) ON DELETE CASCADE,
    reviewer_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    reviewee_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback TEXT,
    endorsement_tags VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Chat Conversations & Messages
CREATE TABLE IF NOT EXISTS public.chat_conversations (
    id BIGSERIAL PRIMARY KEY,
    user_one_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    user_two_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    swap_request_id BIGINT REFERENCES public.swap_requests(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
    sender_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Notifications, Reports & Audit Logs
CREATE TABLE IF NOT EXISTS public.notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    action_url VARCHAR(255),
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_reports (
    id BIGSERIAL PRIMARY KEY,
    reporter_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    reported_user_id BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    related_session_id BIGINT REFERENCES public.skill_sessions(id) ON DELETE SET NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'OTHER',
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    action VARCHAR(80) NOT NULL,
    actor_email VARCHAR(180),
    target_type VARCHAR(60),
    target_id BIGINT,
    details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. SkillsXchange Unified Supabase State Table (used by Supabase API service)
CREATE TABLE IF NOT EXISTS public.skillsxchange_app_state (
    id TEXT PRIMARY KEY DEFAULT 'singleton',
    payload JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Seed Reference Data (Departments, Skill Categories, Skills)
-- ============================================================================

INSERT INTO public.departments (id, code, name) VALUES
    (1, 'CSE', 'Computer Science & Engineering'),
    (2, 'ECE', 'Electronics & Communication Engineering'),
    (3, 'MECH', 'Mechanical Engineering'),
    (4, 'MBA', 'Business & Management'),
    (5, 'DES', 'Design & Creative Arts')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.skill_categories (id, name, description, icon_name, active) VALUES
    (1, 'Tech & Programming', 'Software engineering, web dev, AI, databases', 'code', TRUE),
    (2, 'Design & Creative', 'UI/UX, 3D modelling, graphic design, video editing', 'palette', TRUE),
    (3, 'Languages', 'Foreign language speaking and writing skills', 'globe', TRUE),
    (4, 'Music & Arts', 'Instruments, vocal training, painting', 'music', TRUE),
    (5, 'Academics & Science', 'Math, statistics, physics, research writing', 'book-open', TRUE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.skills (id, category_id, name, description, approved) VALUES
    (1, 1, 'Java & Spring Boot', 'Backend enterprise web services and architecture', TRUE),
    (2, 1, 'Web Development', 'Modern component-based web development', TRUE),
    (3, 1, 'Python', 'Data analysis, scripting, and automation', TRUE),
    (4, 1, 'Data Analysis', 'Data exploration, dashboards, and analytics', TRUE),
    (5, 1, 'Machine Learning', 'Model training, scikit-learn, neural networks', TRUE),
    (6, 2, 'UI/UX Design', 'Wireframing, interactive prototyping, user research', TRUE),
    (7, 2, 'Graphic Design', 'Branding, visual hierarchy, posters', TRUE),
    (8, 2, 'Video Editing', 'Storytelling, cuts, color grading, motion graphics', TRUE),
    (9, 3, 'Spanish', 'Everyday vocabulary, pronunciation, grammar', TRUE),
    (10, 3, 'Spoken English', 'Fluent conversation, pronunciation, and confidence', TRUE),
    (11, 3, 'Communication', 'Public speaking, presentation, and interpersonal skills', TRUE),
    (12, 4, 'Guitar', 'Fingerpicking, open chords, song rhythm', TRUE),
    (13, 4, 'Photography', 'Composition, lighting, portrait & street photography', TRUE),
    (14, 5, 'Excel', 'Formulas, pivot tables, financial & data modeling', TRUE),
    (15, 3, 'English Speaking', 'Spoken fluency and professional communication', TRUE)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skillsxchange_app_state ENABLE ROW LEVEL SECURITY;

-- Public read access for reference catalog tables
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='departments' AND policyname='Public read departments') THEN
        CREATE POLICY "Public read departments" ON public.departments FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='skill_categories' AND policyname='Public read skill_categories') THEN
        CREATE POLICY "Public read skill_categories" ON public.skill_categories FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='skills' AND policyname='Public read skills') THEN
        CREATE POLICY "Public read skills" ON public.skills FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='skillsxchange_app_state' AND policyname='SkillsXchange Supabase state sync') THEN
        CREATE POLICY "SkillsXchange Supabase state sync"
            ON public.skillsxchange_app_state
            FOR ALL
            USING (true)
            WITH CHECK (true);
    END IF;

    -- Enable read/write policies on all SkillsXchange relational tables
    DECLARE
        tbl TEXT;
    BEGIN
        FOREACH tbl IN ARRAY ARRAY[
            'users',
            'student_profiles',
            'teach_skills',
            'learn_skills',
            'availability_slots',
            'swap_requests',
            'skill_sessions',
            'credit_wallets',
            'credit_transactions',
            'reviews',
            'chat_conversations',
            'chat_messages',
            'notifications',
            'user_reports',
            'audit_logs'
        ]
        LOOP
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
            IF NOT EXISTS (
                SELECT 1 FROM pg_policies
                WHERE schemaname = 'public' AND tablename = tbl AND policyname = 'SkillsXchange API access'
            ) THEN
                EXECUTE format(
                    'CREATE POLICY "SkillsXchange API access" ON public.%I FOR ALL USING (true) WITH CHECK (true)',
                    tbl
                );
            END IF;
        END LOOP;
    END;
END
$$;

-- Grant PostgREST API role privileges (required for Supabase publishable/anon keys)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.departments, public.skill_categories, public.skills TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.users,
    public.student_profiles,
    public.teach_skills,
    public.learn_skills,
    public.availability_slots,
    public.swap_requests,
    public.skill_sessions,
    public.credit_wallets,
    public.credit_transactions,
    public.reviews,
    public.chat_conversations,
    public.chat_messages,
    public.notifications,
    public.user_reports,
    public.audit_logs,
    public.skillsxchange_app_state
TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;


