import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import ScenarioCard from '../components/ScenarioCard';
import { SCENARIOS } from '../data/scenarios';

const TraineeSimulationsPage = ({ profile, onSignOut, navLoading }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <Sidebar profile={profile} onSignOut={onSignOut} currentPage="simulations" navLoading={navLoading} />

      <main className="ml-56 p-6 relative z-10 max-w-5xl mx-auto">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 border-b border-cyan-500/10 pb-6"
        >
          <h1 className="text-3xl font-black tracking-tighter uppercase mb-2">
            <span className="neon-text-cyan">SIMULATION</span>
            <span className="text-white">_DECK</span>
          </h1>
          <p className="terminal-font text-xs text-cyan-800 uppercase tracking-[0.3em]">
            Launch a training scenario from the grid
          </p>
        </motion.header>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SCENARIOS.map((s, idx) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 * idx }}
            >
              <ScenarioCard scenario={s} onSelect={(sc) => navigate(`/simulation/${sc.attack_type}`)} isRunning={false} />
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default TraineeSimulationsPage;
