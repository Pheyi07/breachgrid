import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, Target, Trophy } from 'lucide-react';
import { getUserProgress } from '../services/progressService';

const ProgressTracker = ({ profile }) => {
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile?.id) {
        setLoading(false);
        return;
      }
      const data = await getUserProgress(profile.id);
      if (active) {
        setProgress(data);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [profile?.id]);

  if (loading) {
    return (
      <div className="glass-panel p-5 border-cyan-500/20">
        <p className="terminal-font text-[10px] text-cyan-700 uppercase tracking-widest">
          Loading progress telemetry...
        </p>
      </div>
    );
  }

  if (!progress) return null;

  return (
    <div className="glass-panel p-5 border-cyan-500/20">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="text-lg font-black uppercase tracking-tight">
            <span className="neon-text-cyan">Progress</span> Tracker
          </h3>
          <p className="terminal-font text-[10px] text-cyan-700 uppercase tracking-widest mt-1">
            Completion across all simulation tracks
          </p>
        </div>
        <div className="flex gap-3">
          <div className="px-3 py-2 border border-cyan-500/20 bg-black/20">
            <div className="flex items-center gap-1 text-cyan-500 terminal-font text-[10px] uppercase">
              <Target className="w-3 h-3" /> completion
            </div>
            <div className="text-white font-bold">{progress.overallCompletion}%</div>
          </div>
          <div className="px-3 py-2 border border-cyan-500/20 bg-black/20">
            <div className="flex items-center gap-1 text-cyan-500 terminal-font text-[10px] uppercase">
              <Trophy className="w-3 h-3" /> avg score
            </div>
            <div className="text-white font-bold">{progress.avgScore}%</div>
          </div>
        </div>
      </div>

      <div className="w-full h-2 bg-cyan-950/40 overflow-hidden mb-5">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400"
          initial={{ width: 0 }}
          animate={{ width: `${progress.overallCompletion}%` }}
          transition={{ duration: 0.6 }}
        />
      </div>

      <div className="space-y-2">
        {progress.scenarios.map((scenario) => (
          <div
            key={scenario.scenarioId}
            className="flex items-center justify-between p-3 border border-cyan-500/10 bg-black/20"
          >
            <div className="flex items-center gap-2 min-w-0">
              {scenario.completed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-cyan-900 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-sm text-white truncate">{scenario.title}</p>
                <p className="terminal-font text-[9px] text-cyan-700 uppercase tracking-widest">
                  {scenario.completed
                    ? `Attempts: ${scenario.attempts} // Latest: ${scenario.latestScore}/${scenario.latestTotal}`
                    : 'Not yet completed'}
                </p>
              </div>
            </div>
            <div className="text-sm font-bold text-cyan-400">{scenario.percentage}%</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProgressTracker;
