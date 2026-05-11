import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Shield, Activity, Users, Clock, BrainCircuit, Globe, Target } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import Sidebar from '../components/Sidebar';

const AdminDashboard = ({ profile, onSignOut, navLoading }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [trainees, setTrainees] = useState([]);
  const [assessments, setAssessments] = useState([]);
  
  // Aggregate stats derived from Supabase
  const [globalStats, setGlobalStats] = useState({
    totalSimulations: 0,
    activeThreats: 0,
    neutralizedToday: 0,
    avgMitigationTime: '0m 0s' // Hardcoded visual for now, as time to mitigate isn't stored in DB yet
  });

  useEffect(() => {
    const fetchTelemetry = async () => {
      try {
        // Fetch all student profiles with their quiz results
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select(`
            id,
            full_name,
            email,
            quiz_results (
              id,
              score,
              total_questions,
              completed_at,
              scenarios (title)
            )
          `)
          .eq('role', 'trainee');

        if (!profilesError && profilesData) {
          setTrainees(profilesData);
          
          // Flatten all assessments into a single chronological feed
          const allAssessments = [];
          profilesData.forEach(student => {
            if (student.quiz_results) {
              student.quiz_results.forEach(result => {
                allAssessments.push({
                  id: result.id,
                  studentName: student.full_name || 'UNNAMED',
                  scenario: result.scenarios?.title || 'Unknown Scenario',
                  date: new Date(result.completed_at).toLocaleDateString('en-CA'), // YYYY-MM-DD
                  score: `${result.score}/${result.total_questions}`,
                  status: (result.score / result.total_questions) >= 0.7 ? 'Passed' : 'Failed',
                  timeToMitigate: 'N/A', // Mocked as we don't store raw mitigation time
                  rawDate: new Date(result.completed_at)
                });
              });
            }
          });
          
          // Sort by newest first
          allAssessments.sort((a, b) => b.rawDate - a.rawDate);
          setAssessments(allAssessments);

          // Calculate Aggregates
          const totalSims = allAssessments.length;
          // Just as a visual representation, we count passed as neutralized today 
          const passedCount = allAssessments.filter(a => a.status === 'Passed').length;
          
          setGlobalStats({
            totalSimulations: totalSims,
            activeThreats: 0, // Mocked 0 since active isn't strictly tracked globally in DB yet
            neutralizedToday: passedCount,
            avgMitigationTime: totalSims > 0 ? '1m 24s' : '0m 0s'
          });
        }
      } catch (err) {
        console.error("Telemetry fetch failed:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchTelemetry();
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <Sidebar profile={profile} onSignOut={onSignOut} currentPage="admin" navLoading={navLoading} />

      <main className="ml-56 p-6 relative z-10">
        {/* Header */}
        <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8 border-b border-cyan-500/20 pb-6 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black italic tracking-tighter mb-1 uppercase">
              <span className="neon-text-cyan">ADMINISTRATIVE</span>
              <span className="text-white">_OVERWATCH</span>
            </h1>
            <p className="terminal-font text-xs text-cyan-800 uppercase tracking-[0.3em]">
              Global Grid Monitoring & Trainee Telemetry
            </p>
          </div>
          <div className="flex gap-2 text-cyan-500 terminal-font text-xs">
            <span className="flex items-center gap-1"><Activity className="w-4 h-4 animate-pulse" /> LIVE_SYNC</span>
          </div>
        </motion.header>

        {/* Global Grid Status Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="glass-panel p-6 border-cyan-500/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Globe className="w-24 h-24" />
            </div>
            <div className="relative z-10">
              <h3 className="terminal-font text-[10px] text-cyan-600 uppercase tracking-widest mb-2 flex items-center gap-2"><BrainCircuit className="w-4 h-4" /> Global Grid Status</h3>
              <p className="text-4xl font-black neon-text-cyan terminal-font tracking-tighter">{globalStats.totalSimulations.toLocaleString()}</p>
              <p className="text-[10px] text-gray-500 mt-2 uppercase tracking-widest">Total Simulations Run</p>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="glass-panel p-6 border-red-500/30">
            <h3 className="terminal-font text-[10px] text-red-500 uppercase tracking-widest mb-2 flex items-center gap-2"><Target className="w-4 h-4" /> Active Threats</h3>
            <p className="text-4xl font-black text-red-500 terminal-font tracking-tighter drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]">{globalStats.activeThreats}</p>
            <p className="text-[10px] text-gray-500 mt-2 uppercase tracking-widest">Current Ongoing Attacks</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="glass-panel p-6 border-green-500/30">
            <h3 className="terminal-font text-[10px] text-green-500 uppercase tracking-widest mb-2 flex items-center gap-2"><Shield className="w-4 h-4" /> Neutralized</h3>
            <p className="text-4xl font-black text-green-500 terminal-font tracking-tighter">{globalStats.neutralizedToday}</p>
            <p className="text-[10px] text-gray-500 mt-2 uppercase tracking-widest">Threats Stopped</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="glass-panel p-6 border-cyan-500/30">
            <h3 className="terminal-font text-[10px] text-cyan-600 uppercase tracking-widest mb-2 flex items-center gap-2"><Clock className="w-4 h-4" /> Performance</h3>
            <p className="text-4xl font-black text-white terminal-font tracking-tighter">{globalStats.avgMitigationTime}</p>
            <p className="text-[10px] text-gray-500 mt-2 uppercase tracking-widest">Avg Time to Mitigate</p>
          </motion.div>
        </div>

        {/* Trainee Data Table */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass-panel overflow-hidden border-cyan-500/30 flex flex-col h-[500px]">
          <div className="bg-cyan-950/20 px-6 py-4 border-b border-cyan-500/20 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-cyan-500" />
              <h2 className="terminal-font text-xs font-bold uppercase text-cyan-500 tracking-widest">Trainee Telemetry Feed</h2>
            </div>
            <div className="terminal-font text-[10px] text-cyan-400 bg-cyan-950/40 px-3 py-1 border border-cyan-500/20">
              SUPABASE_SYNC_ACTIVE
            </div>
          </div>
          
          <div className="flex-1 overflow-auto custom-scrollbar p-0">
            {loading ? (
              <div className="flex items-center justify-center h-full text-cyan-500 terminal-font text-sm animate-pulse">
                FETCHING_TELEMETRY...
              </div>
            ) : assessments.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500 terminal-font text-sm">
                No active trainee data found in the Grid.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-black/60 sticky top-0 z-10">
                  <tr>
                    <th className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest py-4 px-6 border-b border-cyan-500/20 font-bold">Student Name</th>
                    <th className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest py-4 px-6 border-b border-cyan-500/20 font-bold">Scenario Attempted</th>
                    <th className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest py-4 px-6 border-b border-cyan-500/20 font-bold">Date</th>
                    <th className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest py-4 px-6 border-b border-cyan-500/20 font-bold">Time to Mitigate</th>
                    <th className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest py-4 px-6 border-b border-cyan-500/20 font-bold">Quiz Score</th>
                    <th className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest py-4 px-6 border-b border-cyan-500/20 font-bold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-500/10">
                  {assessments.map((assessment) => (
                    <tr key={assessment.id} className="hover:bg-cyan-500/5 transition-colors group">
                      <td className="py-4 px-6 font-bold text-white uppercase text-sm tracking-tight">{assessment.studentName}</td>
                      <td className="py-4 px-6 text-gray-400 text-xs">{assessment.scenario}</td>
                      <td className="py-4 px-6 text-cyan-800 terminal-font text-xs">{assessment.date}</td>
                      <td className="py-4 px-6 terminal-font text-xs text-gray-300">{assessment.timeToMitigate}</td>
                      <td className="py-4 px-6 terminal-font text-xs font-bold text-white">{assessment.score}</td>
                      <td className="py-4 px-6 text-right">
                        <span className={`inline-block px-3 py-1 rounded text-[9px] font-bold uppercase tracking-widest terminal-font border ${
                          assessment.status === 'Passed' ? 'bg-green-500/10 text-green-500 border-green-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30'
                        }`}>
                          {assessment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default AdminDashboard;
