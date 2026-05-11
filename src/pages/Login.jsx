import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { authService } from '../services/authService';

const REMEMBERED_EMAIL_KEY = 'breachgrid.rememberedEmail';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Convert backend auth errors into clear, user-friendly messages.
  const getFriendlyAuthError = (err) => {
    const fallback = 'Authentication request failed. Please try again.';
    if (!err?.message) return fallback;

    const message = err.message.toLowerCase();
    if (message.includes('invalid login credentials')) return 'Invalid email or password. Please check your credentials.';
    if (message.includes('email') && message.includes('invalid')) return 'Please enter a valid email address.';
    if (message.includes('network')) return 'Network issue detected. Please check your connection and retry.';
    return err.message;
  };

  useEffect(() => {
    // Persist only the email for convenience; never store password data in browser storage.
    const savedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY);
    if (savedEmail) {
      setEmail(savedEmail);
      setResetEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await authService.signIn(email.trim(), password);

      // Respect the checkbox state by storing/removing only the email.
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      window.location.href = '/dashboard';
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const targetEmail = resetEmail.trim();
      await authService.resetPasswordForEmail(targetEmail);
      setSuccess('Password reset link sent. Please check your email.');
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setResetLoading(false);
    }
  };

  const toggleResetMode = () => {
    setError(null);
    setSuccess(null);
    setIsResetMode((prev) => !prev);
    if (!isResetMode && email) {
      setResetEmail(email);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#05050a] p-4">
      <motion.div
        initial={{ opacity: 0, y: 26, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="glass-panel w-full max-w-md p-8 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-cyan-500 shadow-[0_0_10px_#00f3ff]"></div>
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-cyan-500/10 animate-scan" />
        </div>
        
        <header className="text-center mb-8">
          <h1 className="text-3xl font-black italic neon-text-cyan tracking-tighter mb-2">
            BREACH<span className="text-white">GRID</span>
          </h1>
          <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest">
            Identity Verification Required
          </p>
        </header>

        {error && (
          <div className="bg-red-900/20 border border-red-500/50 p-3 mb-6 text-xs text-red-400 terminal-font">
            [ ERROR ]: {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-900/20 border border-emerald-500/40 p-3 mb-6 text-xs text-emerald-300 terminal-font">
            [ SUCCESS ]: {success}
          </div>
        )}

        {isResetMode ? (
          <form onSubmit={handleResetPassword} className="space-y-6">
            <div>
              <label className="block terminal-font text-[10px] text-cyan-600 uppercase mb-2">
                Recovery Email
              </label>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="w-full bg-black/50 border border-cyan-500/30 p-3 text-white terminal-font text-sm focus:border-cyan-400 focus:outline-none transition-colors"
                placeholder="id_alpha@grid.net"
                required
              />
            </div>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={resetLoading}
              className="w-full py-3 bg-cyan-900/30 border border-cyan-500 text-cyan-400 terminal-font font-bold uppercase tracking-widest hover:bg-cyan-500 hover:text-black transition-all disabled:opacity-60"
            >
              {resetLoading ? 'Sending Reset Link...' : 'Send Reset Link //'}
            </motion.button>

            <button
              type="button"
              onClick={toggleResetMode}
              className="w-full text-[11px] terminal-font uppercase tracking-widest text-cyan-600 hover:text-cyan-400 transition-colors"
            >
              Back to Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block terminal-font text-[10px] text-cyan-600 uppercase mb-2">
                Trainee Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (!resetEmail) setResetEmail(e.target.value);
                }}
                className="w-full bg-black/50 border border-cyan-500/30 p-3 text-white terminal-font text-sm focus:border-cyan-400 focus:outline-none transition-colors"
                placeholder="id_alpha@grid.net"
                required
              />
            </div>

            <div>
              <label className="block terminal-font text-[10px] text-cyan-600 uppercase mb-2">
                Access Code
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black/50 border border-cyan-500/30 p-3 text-white terminal-font text-sm focus:border-cyan-400 focus:outline-none transition-colors"
                placeholder="••••••••"
                required
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-[10px] terminal-font text-cyan-600 uppercase tracking-widest cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setRememberMe(checked);
                    if (!checked) {
                      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
                    }
                  }}
                  className="h-4 w-4 accent-cyan-500 bg-black border border-cyan-500/40"
                />
                Remember Me
              </label>
              <button
                type="button"
                onClick={toggleResetMode}
                className="text-[10px] terminal-font uppercase tracking-widest text-cyan-600 hover:text-cyan-400 transition-colors"
              >
                Forgot Password?
              </button>
            </div>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-cyan-900/30 border border-cyan-500 text-cyan-400 terminal-font font-bold uppercase tracking-widest hover:bg-cyan-500 hover:text-black transition-all disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Initialize Session //'}
            </motion.button>
          </form>
        )}

        <footer className="mt-8 text-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-tighter">
            New trainee? <a href="/register" className="text-cyan-600 hover:text-cyan-400">Register in the Grid</a>
          </p>
        </footer>
      </motion.div>
    </div>
  );
};

export default Login;
