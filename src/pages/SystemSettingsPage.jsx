import React from 'react';
import { motion } from 'framer-motion';
import { Settings } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const SystemSettingsPage = ({ profile, onSignOut, navLoading }) => (
  <div className="min-h-screen bg-transparent text-white relative">
    <Sidebar profile={profile} onSignOut={onSignOut} currentPage="system-settings" navLoading={navLoading} />

    <main className="ml-56 p-6 relative z-10 max-w-3xl mx-auto">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-cyan-500/20 pb-6 flex items-center gap-3"
      >
        <Settings className="w-8 h-8 text-cyan-400" />
        <div>
          <h1 className="text-3xl font-black italic tracking-tighter uppercase">
            <span className="neon-text-cyan">SYSTEM</span>
            <span className="text-white">_SETTINGS</span>
          </h1>
          <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-[0.28em] mt-1">
            Super admin control plane // extend with org policies & integrations
          </p>
        </div>
      </motion.header>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-8 glass-panel border border-cyan-500/20 p-6 terminal-font text-xs text-cyan-700"
      >
        <p className="text-cyan-500 uppercase tracking-widest text-[10px] mb-2">Status</p>
        <p className="text-gray-400">
          No additional system toggles are wired in this build. RLS, roles, and auth are managed in Supabase; use Roles &
          Permissions and User Management for access control.
        </p>
      </motion.div>
    </main>
  </div>
);

export default SystemSettingsPage;
