import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { authService } from '../services/authService';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authService.signIn(email, password);
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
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

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block terminal-font text-[10px] text-cyan-600 uppercase mb-2">
              Trainee Email
            </label>
            <input 
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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

          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-cyan-900/30 border border-cyan-500 text-cyan-400 terminal-font font-bold uppercase tracking-widest hover:bg-cyan-500 hover:text-black transition-all"
          >
            {loading ? 'Verifying...' : 'Initialize Session //'}
          </motion.button>
        </form>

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
