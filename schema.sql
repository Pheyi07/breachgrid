-- BreachGrid Supabase Database Schema

-- For roles/permissions (RBAC) and full RLS policies, apply:
--   supabase/migrations/20260507190000_roles_permissions.sql

-- 1. Profiles
CREATE TABLE profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    email TEXT UNIQUE,
    role TEXT CHECK (role IN ('trainee', 'admin', 'super_admin')) DEFAULT 'trainee',
    role_id UUID, -- FK to roles(id): see supabase/migrations/20260507190000_roles_permissions.sql
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Scenarios: Definitions of Grid Anomalies
CREATE TABLE scenarios (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    attack_type TEXT NOT NULL, -- brute_force, sqli, port_scan
    difficulty TEXT CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    learning_objective TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Simulation Attempts: Tracks user progress
CREATE TABLE simulation_attempts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    scenario_id UUID REFERENCES scenarios(id),
    status TEXT DEFAULT 'active', -- active, completed, failed
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 4. Simulation Logs: Real-time event data
CREATE TABLE simulation_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    attempt_id UUID REFERENCES simulation_attempts(id) ON DELETE CASCADE,
    event_type TEXT,
    log_message TEXT,
    source_ip TEXT,
    target_ip TEXT,
    severity TEXT CHECK (severity IN ('info', 'low', 'medium', 'high', 'critical')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Alerts: High-priority security warnings
CREATE TABLE alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    attempt_id UUID REFERENCES simulation_attempts(id) ON DELETE CASCADE,
    alert_title TEXT,
    alert_description TEXT,
    risk_level TEXT,
    recommendation TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Quiz Results: Post-simulation assessment
CREATE TABLE quiz_results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    scenario_id UUID REFERENCES scenarios(id),
    score INTEGER,
    total_questions INTEGER,
    feedback TEXT,
    completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- SEED DATA: Insert Initial Scenarios
INSERT INTO scenarios (id, title, description, attack_type, difficulty, learning_objective) VALUES 
('85f38a5c-7d3c-4e8c-8f2e-4b7e1d5a6c9e', 'Omega Gate Brute Force', 'Attackers are targeting the main SSH portal with credential stuffing. Detect the attack pattern and neutralize the threat.', 'brute_force', 'Beginner', 'Understand failed login patterns and account lockout mechanisms.'),
('b2d9a4c1-5e6f-4a3b-9c8d-7e0f1a2b3c4d', 'SQL Shadow Injection', 'Detect and isolate a blind SQL injection targeting the master user database. Analyze the payload signatures.', 'sqli', 'Intermediate', 'Identify SQL injection payloads and understand parameterization.'),
('c3e1a7b2-4d5e-6f7a-8b9c-0d1e2f3a4b5c', 'Ghost Packet Port Scan', 'Trace and block an automated port discovery scan on the internal network. Map the reconnaissance pattern.', 'port_scan', 'Advanced', 'Detect network reconnaissance and implement firewall rules.');
