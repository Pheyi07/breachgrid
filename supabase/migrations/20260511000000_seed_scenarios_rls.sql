-- ============================================================================
-- BreachGrid: Seed scenarios + RLS policies for simulation/quiz tables
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor > New query)
-- ============================================================================

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. SEED SCENARIOS (idempotent — skips if already present)
-- ═══════════════════════════════════════════════════════════════════════════

INSERT INTO scenarios (id, title, description, attack_type, difficulty, learning_objective) VALUES
  ('85f38a5c-7d3c-4e8c-8f2e-4b7e1d5a6c9e',
   'Omega Gate Brute Force',
   'Attackers are targeting the main SSH portal with credential stuffing. Detect the attack pattern and neutralize the threat.',
   'brute_force', 'Beginner',
   'Understand failed login patterns and account lockout mechanisms.'),

  ('b2d9a4c1-5e6f-4a3b-9c8d-7e0f1a2b3c4d',
   'SQL Shadow Injection',
   'Detect and isolate a blind SQL injection targeting the master user database. Analyze the payload signatures.',
   'sqli', 'Intermediate',
   'Identify SQL injection payloads and understand parameterization.'),

  ('c3e1a7b2-4d5e-6f7a-8b9c-0d1e2f3a4b5c',
   'Ghost Packet Port Scan',
   'Trace and block an automated port discovery scan on the internal network. Map the reconnaissance pattern.',
   'port_scan', 'Advanced',
   'Detect network reconnaissance and implement firewall rules.')
ON CONFLICT (id) DO NOTHING;


-- ═══════════════════════════════════════════════════════════════════════════
-- 2. ENABLE RLS on all game tables (safe to re-run)
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE scenarios            ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulation_attempts  ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulation_logs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts               ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_results         ENABLE ROW LEVEL SECURITY;


-- ═══════════════════════════════════════════════════════════════════════════
-- 3. RLS POLICIES — scenarios (read-only for all authenticated users)
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Authenticated users can read scenarios" ON scenarios;
CREATE POLICY "Authenticated users can read scenarios"
  ON scenarios FOR SELECT
  TO authenticated
  USING (true);


-- ═══════════════════════════════════════════════════════════════════════════
-- 4. RLS POLICIES — simulation_attempts (users own their attempts)
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Users can insert own attempts" ON simulation_attempts;
CREATE POLICY "Users can insert own attempts"
  ON simulation_attempts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can read own attempts" ON simulation_attempts;
CREATE POLICY "Users can read own attempts"
  ON simulation_attempts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own attempts" ON simulation_attempts;
CREATE POLICY "Users can update own attempts"
  ON simulation_attempts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can read all attempts (for overwatch)
DROP POLICY IF EXISTS "Admins can read all attempts" ON simulation_attempts;
CREATE POLICY "Admins can read all attempts"
  ON simulation_attempts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'super_admin')
    )
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- 5. RLS POLICIES — simulation_logs (via attempt ownership)
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Users can insert logs for own attempts" ON simulation_logs;
CREATE POLICY "Users can insert logs for own attempts"
  ON simulation_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM simulation_attempts
      WHERE simulation_attempts.id = attempt_id
        AND simulation_attempts.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can read logs for own attempts" ON simulation_logs;
CREATE POLICY "Users can read logs for own attempts"
  ON simulation_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM simulation_attempts
      WHERE simulation_attempts.id = attempt_id
        AND simulation_attempts.user_id = auth.uid()
    )
  );

-- Admins can read all logs
DROP POLICY IF EXISTS "Admins can read all logs" ON simulation_logs;
CREATE POLICY "Admins can read all logs"
  ON simulation_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'super_admin')
    )
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- 6. RLS POLICIES — alerts (via attempt ownership)
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Users can insert alerts for own attempts" ON alerts;
CREATE POLICY "Users can insert alerts for own attempts"
  ON alerts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM simulation_attempts
      WHERE simulation_attempts.id = attempt_id
        AND simulation_attempts.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can read alerts for own attempts" ON alerts;
CREATE POLICY "Users can read alerts for own attempts"
  ON alerts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM simulation_attempts
      WHERE simulation_attempts.id = attempt_id
        AND simulation_attempts.user_id = auth.uid()
    )
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- 7. RLS POLICIES — quiz_results (users own their results)
-- ═══════════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "Users can insert own quiz results" ON quiz_results;
CREATE POLICY "Users can insert own quiz results"
  ON quiz_results FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can read own quiz results" ON quiz_results;
CREATE POLICY "Users can read own quiz results"
  ON quiz_results FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can read all quiz results
DROP POLICY IF EXISTS "Admins can read all quiz results" ON quiz_results;
CREATE POLICY "Admins can read all quiz results"
  ON quiz_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'super_admin')
    )
  );
