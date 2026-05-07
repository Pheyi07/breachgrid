import React, { useState, useEffect } from 'react';
import { Activity, Shield, Clock, Zap } from 'lucide-react';

const StatsBar = ({ logs = [], anomalyCount = 0, isActive = false }) => {
  const [uptime, setUptime] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setUptime(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  return (
    <div className="glass-panel px-4 py-2 flex items-center justify-between gap-6 mb-6 border-cyan-500/10">
      <div className="flex items-center gap-6">
        {/* Status */}
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-red-500 animate-pulse' : 'bg-green-500 status-dot'}`} />
          <span className={`terminal-font text-[10px] uppercase font-bold ${isActive ? 'text-red-500' : 'text-green-500'}`}>
            {isActive ? 'THREAT_ACTIVE' : 'ALL_CLEAR'}
          </span>
        </div>

        {/* Divider */}
        <div className="w-px h-4 bg-cyan-500/15" />

        {/* Log count */}
        <div className="flex items-center gap-1.5 text-[10px] terminal-font text-cyan-700">
          <Activity className="w-3 h-3" />
          <span>EVENTS: <span className="text-cyan-500 font-bold">{logs.length}</span></span>
        </div>

        {/* Anomaly count */}
        <div className="flex items-center gap-1.5 text-[10px] terminal-font text-cyan-700">
          <Shield className="w-3 h-3" />
          <span>ALERTS: <span className={`font-bold ${anomalyCount > 0 ? 'text-red-500' : 'text-cyan-500'}`}>{anomalyCount}</span></span>
        </div>

        {/* Uptime */}
        <div className="flex items-center gap-1.5 text-[10px] terminal-font text-cyan-700">
          <Clock className="w-3 h-3" />
          <span>SESSION: <span className="text-cyan-500 font-bold tabular-nums">{formatUptime(uptime)}</span></span>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-1.5 text-[10px] terminal-font text-cyan-800">
        <Zap className="w-3 h-3" />
        <span>SIM_ENGINE: ONLINE</span>
      </div>
    </div>
  );
};

export default StatsBar;
