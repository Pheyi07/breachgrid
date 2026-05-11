import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ScrollText } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { supabase } from '../services/supabaseClient';

const TraineeLogsPage = ({ profile, onSignOut, navLoading }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile?.id) {
        setLoading(false);
        return;
      }
      setError(null);
      try {
        const { data: attempts, error: aErr } = await supabase
          .from('simulation_attempts')
          .select('id')
          .eq('user_id', profile.id);
        if (aErr) throw aErr;
        const ids = (attempts || []).map((a) => a.id).filter(Boolean);
        if (ids.length === 0) {
          if (active) {
            setLogs([]);
            setLoading(false);
          }
          return;
        }
        const { data: rows, error: lErr } = await supabase
          .from('simulation_logs')
          .select('id, event_type, log_message, source_ip, severity, created_at, attempt_id')
          .in('attempt_id', ids)
          .order('created_at', { ascending: false })
          .limit(300);
        if (lErr) throw lErr;
        if (active) setLogs(rows || []);
      } catch (e) {
        if (active) {
          setError(e.message || 'Unable to load logs (check session / RLS).');
          setLogs([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [profile?.id]);

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <Sidebar profile={profile} onSignOut={onSignOut} currentPage="logs" navLoading={navLoading} />

      <main className="ml-56 p-6 relative z-10 max-w-4xl mx-auto">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 border-b border-cyan-500/10 pb-6 flex items-end gap-3"
        >
          <ScrollText className="w-8 h-8 text-cyan-500" />
          <div>
            <h1 className="text-2xl font-black tracking-tighter uppercase">
              <span className="neon-text-cyan">SIMULATION</span>
              <span className="text-white">_LOGS</span>
            </h1>
            <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-[0.28em] mt-1">
              Your persisted telemetry from grid runs
            </p>
          </div>
        </motion.header>

        {loading ? (
          <div className="terminal-font text-xs text-cyan-600 animate-pulse py-12 text-center">LOADING_LOG_STREAM...</div>
        ) : error ? (
          <div className="glass-panel border border-amber-500/30 p-4 text-[11px] terminal-font text-amber-200">{error}</div>
        ) : logs.length === 0 ? (
          <div className="glass-panel border border-cyan-500/15 p-8 text-center terminal-font text-xs text-cyan-700">
            No stored logs yet. Complete a simulation to generate entries.
          </div>
        ) : (
          <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {logs.map((row) => (
              <div
                key={row.id}
                className="glass-panel border border-cyan-500/10 p-3 text-[11px] terminal-font text-gray-300"
              >
                <div className="flex flex-wrap justify-between gap-2 text-[9px] text-cyan-700 uppercase mb-1">
                  <span>{row.event_type || 'event'}</span>
                  <span>{row.severity || 'info'}</span>
                  <span className="tabular-nums">{row.created_at ? new Date(row.created_at).toLocaleString() : '—'}</span>
                </div>
                <p className="text-cyan-100/90 whitespace-pre-wrap break-words">{row.log_message}</p>
                {row.source_ip && (
                  <p className="text-[9px] text-cyan-900 mt-2 uppercase">src: {row.source_ip}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default TraineeLogsPage;
