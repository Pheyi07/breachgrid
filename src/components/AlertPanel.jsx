import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';

const AlertPanel = ({ alerts = [], onClear }) => {
  if (alerts.length === 0) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3 mb-6"
    >
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-red-500 animate-pulse" />
          <h2 className="terminal-font text-xs font-bold uppercase tracking-widest text-red-500 animate-pulse">
            Critical Anomalies Detected ({alerts.length})
          </h2>
        </div>
        {onClear && (
          <button 
            onClick={onClear}
            className="flex items-center gap-1 text-[9px] terminal-font text-gray-600 hover:text-red-400 uppercase tracking-tighter transition-colors"
          >
            <X className="w-3 h-3" />
            Acknowledge All
          </button>
        )}
      </div>
      
      <AnimatePresence>
        {alerts.map((alert, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, x: -20, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.95 }}
            transition={{ delay: idx * 0.1 }}
            className="glass-panel border-red-500/30 p-4 bg-red-950/10 relative overflow-hidden group alert-pulse"
          >
            {/* Scanning Line Animation */}
            <div className="absolute top-0 left-0 w-full h-[1px] bg-red-500/30 animate-scan" />
            
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <h4 className="text-red-500 font-bold text-sm uppercase tracking-tighter group-hover:neon-text-red transition-all">
                  {alert.alert_title}
                </h4>
              </div>
              <span className="terminal-font text-[9px] bg-red-500 text-black px-1.5 py-0.5 font-black shrink-0">
                {alert.risk_level?.toUpperCase()}
              </span>
            </div>
            
            <p className="text-gray-400 text-xs mb-3 leading-relaxed pl-5">
              {alert.alert_description}
            </p>
            
            <div className="text-[10px] text-red-400 terminal-font bg-red-900/20 p-2 border border-red-500/20 ml-5">
              <span className="text-red-600 font-bold mr-2">RECOMMENDED_ACTION:</span>
              {alert.recommendation}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  );
};

export default AlertPanel;
