import React from 'react';
import { motion } from 'framer-motion';

/** Shown when a Supabase Auth session exists but no matching profiles row loads (migrate DB or reconnect). */
const NoProfileDisconnect = ({ onDisconnect }) => (
  <div className="min-h-screen flex items-center justify-center bg-[#05050a] p-4">
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel max-w-md w-full p-8 border border-amber-500/30 space-y-4">
      <h1 className="terminal-font text-sm text-amber-300 uppercase tracking-[0.2em]">Profile Desync Detected</h1>
      <p className="text-xs terminal-font text-gray-400 leading-relaxed">
        Authenticated token is valid but the operator profile row is missing or inaccessible. Confirm Supabase migrations and RLS, then reconnect.
      </p>
      <button type="button" onClick={onDisconnect} className="w-full py-3 terminal-font text-[10px] uppercase tracking-[0.2em] bg-red-950/40 border border-red-500/40 text-red-300 hover:bg-red-500/10">
        Clear Session & Return to Login
      </button>
    </motion.div>
  </div>
);

export default NoProfileDisconnect;
