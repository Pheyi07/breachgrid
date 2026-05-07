import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import ScenarioCard from '../components/ScenarioCard';
import Sidebar from '../components/Sidebar';
import ProgressTracker from '../components/ProgressTracker';
import { SCENARIOS } from '../data/scenarios';

const Dashboard = ({ profile, onSignOut, isAdmin }) => {
  const navigate = useNavigate();

  const handleSelectScenario = (scenario) => {
    navigate(`/simulation/${scenario.attack_type}`);
  };

  const scenarios = SCENARIOS;

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <Sidebar 
        profile={profile} 
        isAdmin={isAdmin} 
        onSignOut={onSignOut}
        currentPage="dashboard"
      />

      <main className="ml-56 p-6 relative z-10 max-w-5xl mx-auto">
        <motion.header 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 border-b border-cyan-500/10 pb-6"
        >
          <h1 className="text-3xl font-black tracking-tighter uppercase mb-2">
            <span className="neon-text-cyan">SCENARIO</span>
            <span className="text-white">_HUB</span>
          </h1>
          <p className="terminal-font text-xs text-cyan-800 uppercase tracking-[0.3em]">
            Select a simulation directive to begin training
          </p>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="mb-6"
        >
          <ProgressTracker profile={profile} />
        </motion.section>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {scenarios.map((s, idx) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * idx }}
            >
              <ScenarioCard 
                scenario={s} 
                onSelect={handleSelectScenario}
                isRunning={false}
              />
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
