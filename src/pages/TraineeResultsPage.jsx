import React from 'react';
import { motion } from 'framer-motion';
import { UserCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ProgressTracker from '../components/ProgressTracker';

const TraineeResultsPage = ({ profile, onSignOut, navLoading }) => (
  <div className="min-h-screen bg-transparent text-white relative">
    <Sidebar profile={profile} onSignOut={onSignOut} currentPage="results" navLoading={navLoading} />

    <main className="ml-56 p-6 relative z-10 max-w-3xl mx-auto space-y-8">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-cyan-500/10 pb-6 flex items-end gap-3"
      >
        <UserCircle className="w-8 h-8 text-cyan-500" />
        <div>
          <h1 className="text-2xl font-black tracking-tighter uppercase">
            <span className="neon-text-cyan">RESULTS</span>
            <span className="text-white">_PROFILE</span>
          </h1>
          <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-[0.28em] mt-1">
            Scores and completion from Supabase + local cache
          </p>
        </div>
      </motion.header>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel border border-cyan-500/15 p-5"
      >
        <h2 className="terminal-font text-[10px] text-cyan-600 uppercase tracking-widest mb-3">Operator</h2>
        <p className="text-white font-bold">{profile?.full_name || '—'}</p>
        <p className="terminal-font text-xs text-cyan-700 mt-1">{profile?.email || '—'}</p>
      </motion.section>

      <ProgressTracker profile={profile} />
    </main>
  </div>
);

export default TraineeResultsPage;
