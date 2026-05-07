import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Zap, Wifi, AlertTriangle } from 'lucide-react';

const ScenarioCard = ({ scenario, onSelect, isRunning }) => {
  const intensity = scenario.difficulty === 'Advanced' ? 88 : scenario.difficulty === 'Intermediate' ? 64 : 36;

  const getDifficultyColor = (diff) => {
    switch (diff?.toLowerCase()) {
      case 'beginner': return 'text-green-500 border-green-500/30 bg-green-500/10';
      case 'intermediate': return 'text-amber-500 border-amber-500/30 bg-amber-500/10';
      case 'advanced': return 'text-red-500 border-red-500/30 bg-red-500/10';
      default: return 'text-cyan-500 border-cyan-500/30 bg-cyan-500/10';
    }
  };

  const getAttackIcon = (type) => {
    switch (type) {
      case 'brute_force': return <Shield className="w-4 h-4" />;
      case 'sqli': return <Zap className="w-4 h-4" />;
      case 'port_scan': return <Wifi className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      whileHover={{ scale: 1.025, y: -6 }}
      whileTap={{ scale: 0.98 }}
      className="glass-panel corner-decoration group relative p-5 transition-all duration-300 cursor-pointer overflow-hidden"
      onClick={() => !isRunning && onSelect(scenario)}
    >
      <div className="pointer-events-none absolute -inset-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[radial-gradient(circle_at_top_right,rgba(0,243,255,0.16),transparent_55%)]" />
      {/* Hover glow line */}
      <div className="absolute top-0 left-0 w-0 group-hover:w-full h-[1px] bg-gradient-to-r from-cyan-500 to-transparent transition-all duration-500" />
      
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <div className="text-cyan-500 opacity-50 group-hover:opacity-100 transition-opacity">
            {getAttackIcon(scenario.attack_type)}
          </div>
          <h3 className="text-sm font-bold tracking-tight neon-text-cyan uppercase">
            {scenario.title}
          </h3>
        </div>
        <span className={`terminal-font text-[9px] font-bold uppercase px-2 py-0.5 border ${getDifficultyColor(scenario.difficulty)}`}>
          {scenario.difficulty}
        </span>
      </div>

      <p className="text-gray-500 text-xs mb-4 leading-relaxed pl-6">
        {scenario.description}
      </p>

      <div className="flex items-center justify-between border-t border-cyan-500/10 pt-3">
        <span className="terminal-font text-[9px] text-cyan-800 uppercase bg-cyan-950/30 px-2 py-0.5">
          VECTOR: {(scenario.attack_type || '').replace(/_/g, ' ')}
        </span>
        <span className="terminal-font text-[9px] text-cyan-700">
          INTENSITY {intensity}%
        </span>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            if (!isRunning) onSelect(scenario);
          }}
          disabled={isRunning}
          className={`text-[10px] font-black uppercase tracking-widest transition-colors ${
            isRunning 
              ? 'text-gray-700 cursor-not-allowed' 
              : 'text-cyan-500 group-hover:text-white hover:text-white'
          }`}
        >
          {isRunning ? 'RUNNING...' : 'Initialize //'}
        </button>
      </div>
      <div className="mt-3 h-1 w-full bg-cyan-950/30 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
          initial={{ width: 0 }}
          animate={{ width: `${intensity}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </motion.div>
  );
};

export default ScenarioCard;
