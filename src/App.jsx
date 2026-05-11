import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from './services/supabaseClient';
import { loadEnrichedProfile } from './utils/rbac';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import SimulationView from './pages/SimulationView';
import RolesPermissionsPage from './pages/RolesPermissionsPage';
import TraineeSimulationsPage from './pages/TraineeSimulationsPage';
import TraineeLogsPage from './pages/TraineeLogsPage';
import TraineeQuizHubPage from './pages/TraineeQuizHubPage';
import TraineeResultsPage from './pages/TraineeResultsPage';
import UserManagementPage from './pages/UserManagementPage';
import SystemSettingsPage from './pages/SystemSettingsPage';
import ProtectedRoute from './components/ProtectedRoute';
import NoProfileDisconnect from './pages/NoProfileDisconnect';

const PageShell = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
    transition={{ duration: 0.25, ease: 'easeOut' }}
    className="min-h-screen"
  >
    {children}
  </motion.div>
);

const App = () => {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileSyncing, setProfileSyncing] = useState(false);

  useEffect(() => {
    let mounted = true;
    let authReadyFired = false;

    const markReady = () => {
      if (!authReadyFired && mounted) {
        authReadyFired = true;
        setAuthReady(true);
      }
    };

    const loadProfile = async (userId) => {
      setProfileSyncing(true);
      try {
        const profilePromise = loadEnrichedProfile(userId);
        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Profile load timeout')), 5000)
        );
        const enriched = await Promise.race([profilePromise, timeout]);
        if (mounted) setProfile(enriched);
      } catch (err) {
        console.error('Profile fetch failed:', err);
        if (mounted) setProfile(null);
      } finally {
        if (mounted) setProfileSyncing(false);
      }
    };

    const reconcile = async (nextSession) => {
      const uid = nextSession?.user?.id ?? null;
      setSession(nextSession);
      if (uid) {
        if (mounted) setProfile(null);
        await loadProfile(uid);
      } else if (mounted) {
        setProfile(null);
        setProfileSyncing(false);
      }
    };

    // Race getSession against a timeout — Supabase gotrue-js internal lock
    // can hang indefinitely if a previous tab left an orphaned lock.
    const SESSION_TIMEOUT_MS = 4000;

    (async () => {
      try {
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('getSession timeout')), SESSION_TIMEOUT_MS)
        );
        const { data: { session: initial } } = await Promise.race([sessionPromise, timeoutPromise]);
        if (!mounted) return;
        await reconcile(initial);
      } catch (err) {
        console.warn('Auth init fell back (lock timeout or network):', err.message);
      } finally {
        markReady();
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_evt, nextSession) => {
      if (!mounted) return;
      markReady();
      await reconcile(nextSession);
    });

    // Hard safety net — show login if nothing fires within 6s
    const safetyTimer = setTimeout(markReady, 6000);

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    // Clear React state immediately so the UI shows login — don't wait for
    // supabase.auth.signOut() which can also hang on the same lock issue.
    setSession(null);
    setProfile(null);
    setProfileSyncing(false);
    try {
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((r) => setTimeout(r, 3000)),
      ]);
    } catch (e) {
      console.warn('signOut error (session cleared locally):', e.message);
    }
  };

  const shellProps = {
    profile,
    onSignOut: handleSignOut,
    navLoading: profileSyncing,
  };

  const routeBusy = profileSyncing;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#020205] flex flex-col items-center justify-center">
        <div className="grid-bg" />
        <div className="relative z-10 text-center">
          <h1 className="text-2xl font-black italic neon-text-cyan tracking-tighter mb-4">
            BREACH<span className="text-white">GRID</span>
          </h1>
          <div className="terminal-font text-xs text-cyan-500 animate-pulse tracking-widest">ESTABLISHING SECURE CONNECTION...</div>
          <div className="mt-6 w-48 h-0.5 bg-cyan-950 mx-auto overflow-hidden">
            <div className="h-full bg-cyan-500 animate-pulse" style={{ width: '60%' }} />
          </div>
        </div>
      </div>
    );
  }

  const AppRoutes = () => {
    const location = useLocation();

    return (
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route
            path="/login"
            element={
              !session ? (
                <PageShell>
                  <Login />
                </PageShell>
              ) : routeBusy ? (
                <PageShell>
                  <div className="min-h-[50vh] flex items-center justify-center terminal-font text-xs text-cyan-500 animate-pulse">
                    RESOLVING_OPERATOR_PROFILE...
                  </div>
                </PageShell>
              ) : profile ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <NoProfileDisconnect onDisconnect={handleSignOut} />
              )
            }
          />
          <Route
            path="/register"
            element={
              !session ? (
                <PageShell>
                  <Register />
                </PageShell>
              ) : routeBusy ? (
                <PageShell>
                  <div className="min-h-[50vh] flex items-center justify-center terminal-font text-xs text-cyan-500 animate-pulse">
                    RESOLVING_OPERATOR_PROFILE...
                  </div>
                </PageShell>
              ) : profile ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <NoProfileDisconnect onDisconnect={handleSignOut} />
              )
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requirePermission="view_dashboard">
                <PageShell>
                  <Dashboard {...shellProps} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/simulation/:attackType"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requirePermission="run_simulations">
                <PageShell>
                  <SimulationView {...shellProps} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/simulations"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requirePermission="view_dashboard">
                <PageShell>
                  <TraineeSimulationsPage {...shellProps} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/logs"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requirePermission="view_logs">
                <PageShell>
                  <TraineeLogsPage {...shellProps} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/quiz"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requirePermission="take_quiz">
                <PageShell>
                  <TraineeQuizHubPage {...shellProps} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/results"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requirePermission="view_results">
                <PageShell>
                  <TraineeResultsPage {...shellProps} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-overwatch"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requireAdminConsole>
                <PageShell>
                  <Navigate to="/admin" replace />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute
                session={session}
                profile={profile}
                loading={routeBusy}
                requireAdminConsole
              >
                <PageShell>
                  <AdminDashboard {...shellProps} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/roles-permissions"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requireSuperAdminRole>
                <PageShell>
                  <RolesPermissionsPage profile={profile} onSignOut={handleSignOut} navLoading={profileSyncing} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requireSuperAdminRole>
                <PageShell>
                  <UserManagementPage profile={profile} onSignOut={handleSignOut} navLoading={profileSyncing} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute session={session} profile={profile} loading={routeBusy} requireSuperAdminRole>
                <PageShell>
                  <SystemSettingsPage profile={profile} onSignOut={handleSignOut} navLoading={profileSyncing} />
                </PageShell>
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to={session ? '/dashboard' : '/login'} replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    );
  };

  return (
    <Router>
      <div className="scanlines" />
      <div className="grid-bg" />
      <AppRoutes />
    </Router>
  );
};

export default App;
