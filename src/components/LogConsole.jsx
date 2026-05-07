import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LogConsole = ({ logs = [] }) => {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-500';
      case 'high': return 'text-amber-500';
      case 'medium': return 'text-cyan-400';
      case 'low': return 'text-green-500';
      default: return 'text-cyan-600';
    }
  };

  const getSeverityBadge = (severity) => {
    const s = severity || 'info';
    return `severity-${s}`;
  };

  return (
    <div className="glass-panel flex flex-col h-72 border-t-2 border-cyan-500/50 overflow-hidden">
      {/* Header */}
      <div className="bg-cyan-950/20 px-4 py-2 flex justify-between items-center border-b border-cyan-500/20">
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            <div className="w-2 h-2 rounded-full bg-red-500/60" />
            <div className="w-2 h-2 rounded-full bg-amber-500/60" />
            <div className="w-2 h-2 rounded-full bg-green-500/60" />
          </div>
          <span className="terminal-font text-[10px] uppercase tracking-widest neon-text-cyan">
            [ LIVE_EVENT_LOG ]
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="terminal-font text-[9px] text-cyan-800">
            ENTRIES: {logs.length}
          </span>
          <span className={`text-[9px] terminal-font flex items-center gap-1 ${logs.length > 0 ? 'text-green-500' : 'text-cyan-800'}`}>
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${logs.length > 0 ? 'bg-green-500 status-dot' : 'bg-cyan-800'}`} />
            {logs.length > 0 ? 'STREAM_ACTIVE' : 'AWAITING_INPUT'}
          </span>
        </div>
      </div>
      
      {/* Log output area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 terminal-font text-xs space-y-1.5 custom-scrollbar bg-black/40"
      >
        {logs.length === 0 ? (
          <div className="text-cyan-900 animate-pulse cursor-blink">
            Initializing log stream...
          </div>
        ) : (
          <AnimatePresence>
            {logs.map((log, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="flex gap-3 py-0.5 hover:bg-white/[0.02] px-1 -mx-1 rounded"
              >
                <span className="text-cyan-800 shrink-0 tabular-nums">
                  [{new Date(log.created_at || Date.now()).toISOString().substring(11, 23).replace('.', ':')}]
                </span>
                <span className={`shrink-0 inline-flex items-center px-1.5 py-0 text-[9px] font-bold uppercase ${getSeverityBadge(log.severity)}`}>
                  {(log.event_type || 'UNKNOWN').toUpperCase()}
                </span>
                <span className="text-gray-400 leading-relaxed">
                  {log.log_message}
                </span>
                {log.source_ip && log.source_ip !== 'SYSTEM' && (
                  <span className="shrink-0 text-cyan-900 ml-auto">
                    [{log.source_ip}]
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
      
      {/* Footer status bar */}
      <div className="bg-black/80 px-4 py-1.5 text-[9px] text-cyan-900 terminal-font flex justify-between border-t border-cyan-500/10">
        <div className="flex gap-4">
          <span>PROTOCOL: SYSLOG/UDP</span>
          <span>BUFFER: {logs.length}/1024</span>
        </div>
        <div className="flex gap-4">
          <span>GATEWAY: CONNECTED</span>
          <span>LATENCY: {Math.floor(Math.random() * 15 + 5)}ms</span>
        </div>
      </div>
    </div>
  );
};

export default LogConsole;
