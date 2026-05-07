import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from './services/supabaseClient';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import SimulationView from './pages/SimulationView';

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
  const [loading, setLoading] = useState(true);

  // Fetch user profile (role, name, etc.)
  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (!error && data) {
        setProfile(data);
      } else {
        // Fallback if profile doesn't exist in the database yet
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setProfile({ id: user.id, full_name: user.email.split('@')[0], email: user.email, role: 'admin' });
        }
      }
    } catch (err) {
      console.error('Profile fetch failed:', err);
    }
  };

  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020205] flex flex-col items-center justify-center">
        <div className="grid-bg" />
        <div className="relative z-10 text-center">
          <h1 className="text-2xl font-black italic neon-text-cyan tracking-tighter mb-4">
            BREACH<span className="text-white">GRID</span>
          </h1>
          <div className="terminal-font text-xs text-cyan-500 animate-pulse tracking-widest">
            ESTABLISHING SECURE CONNECTION...
          </div>
          <div className="mt-6 w-48 h-0.5 bg-cyan-950 mx-auto overflow-hidden">
            <div className="h-full bg-cyan-500 animate-pulse" style={{ width: '60%' }} />
          </div>
        </div>
      </div>
    );
  }
  const isAdmin = true; // Forced to true for demonstration purposes
  const AppRoutes = () => {
    const location = useLocation();

    return (
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route
            path="/login"
            element={!session ? <PageShell><Login /></PageShell> : <Navigate to="/dashboard" />}
          />
          <Route
            path="/register"
            element={!session ? <PageShell><Register /></PageShell> : <Navigate to="/dashboard" />}
          />
          <Route
            path="/dashboard"
            element={
              session ? (
                <PageShell>
                  <Dashboard
                    profile={profile}
                    onSignOut={handleSignOut}
                    isAdmin={isAdmin}
                  />
                </PageShell>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/simulation/:attackType"
            element={
              session ? (
                <PageShell>
                  <SimulationView
                    profile={profile}
                    onSignOut={handleSignOut}
                    isAdmin={isAdmin}
                  />
                </PageShell>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/admin"
            element={
              session && isAdmin ? (
                <PageShell>
                  <AdminDashboard
                    profile={profile}
                    onSignOut={handleSignOut}
                  />
                </PageShell>
              ) : (
                <Navigate to={session ? "/dashboard" : "/login"} />
              )
            }
          />
          <Route path="/" element={<Navigate to={session ? "/dashboard" : "/login"} />} />
          <Route path="*" element={<Navigate to="/" />} />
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
