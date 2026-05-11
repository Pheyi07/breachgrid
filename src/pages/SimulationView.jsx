import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Activity, Terminal, AlertTriangle, ArrowLeft, Crosshair, Server } from 'lucide-react';
import NetworkGrid from '../components/NetworkGrid';
import LogConsole from '../components/LogConsole';
import AlertPanel from '../components/AlertPanel';
import Quiz from '../components/Quiz';
import Sidebar from '../components/Sidebar';
import CybercoreBackground from '../components/ui/cybercore-section-hero';
import { simulationService } from '../services/simulationService';
import { logService } from '../services/logService';
import { assessmentService } from '../services/assessmentService';
import { supabase } from '../services/supabaseClient';
import { quizzes } from '../data/quizzes';
import { SCENARIOS_BY_ATTACK } from '../data/scenarios';

const SimulationView = ({ profile, onSignOut, navLoading }) => {
  const { attackType } = useParams();
  const navigate = useNavigate();
  const scenario = SCENARIOS_BY_ATTACK[attackType];
  
  const gridRef = useRef(null);
  const logStreamRef = useRef(null);

  const [logs, setLogs] = useState([{ event_type: 'sys_init', log_message: `Simulation Environment Loaded: ${scenario?.title}`, severity: 'info', created_at: new Date().toISOString() }]);
  const [activeAnomalies, setActiveAnomalies] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isNeutralized, setIsNeutralized] = useState(false);
  const [showAssessment, setShowAssessment] = useState(false);
  const attemptIdRef = useRef(null);
  
  const [maliciousIp, setMaliciousIp] = useState('');
  
  const [tacticInput, setTacticInput] = useState('');

  const threatPalette = scenario?.difficulty === 'Advanced'
    ? {
        chip: 'text-red-400 border-red-500/40 bg-red-950/30',
        glow: 'shadow-[0_0_25px_rgba(255,0,60,0.25)]',
      }
    : scenario?.difficulty === 'Intermediate'
      ? {
          chip: 'text-amber-400 border-amber-500/40 bg-amber-950/30',
          glow: 'shadow-[0_0_25px_rgba(255,191,0,0.2)]',
        }
      : {
          chip: 'text-green-400 border-green-500/40 bg-green-950/30',
          glow: 'shadow-[0_0_25px_rgba(57,255,20,0.2)]',
        };

  // If invalid attack type, redirect to dashboard
  useEffect(() => {
    if (!scenario) navigate('/dashboard');
    return () => clearInterval(logStreamRef.current);
  }, [scenario, navigate]);

  const generateRandomIp = () => {
    return `${Math.floor(Math.random() * 255 + 1)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
  };

  const getLogTemplate = (ip) => {
    if (attackType === 'brute_force') return { type: 'auth_fail', msg: `target: ${scenario.nodeName} // attempt: user=root/admin` };
    if (attackType === 'sqli') return { type: 'sql_error', msg: `[DB_WARN] Malformed syntax detected from ${ip}: SELECT * FROM users WHERE id = '1' OR '1'='1'` };
    return { type: 'tcp_syn', msg: `target: ${scenario.nodeName} // port: ${[22, 80, 443, 3306, 8080][Math.floor(Math.random() * 5)]}` };
  };

  const handleLaunchSimulation = async () => {
    if (isSimulating || !scenario || isNeutralized) return;
    
    try {
      setIsSimulating(true);
      const generatedIp = generateRandomIp();
      setMaliciousIp(generatedIp);

      // Create a simulation_attempt record in Supabase so logs can be persisted
      if (profile?.id) {
        try {
          const { data: attempt, error: attemptErr } = await supabase
            .from('simulation_attempts')
            .insert([{ user_id: profile.id, scenario_id: scenario.id }])
            .select('id')
            .single();
          if (!attemptErr && attempt) {
            attemptIdRef.current = attempt.id;
          }
        } catch (e) {
          console.warn('Could not create simulation attempt:', e.message);
        }
      }
      
      // Trigger D3 Grid Animation (External -> Target Node)
      if (gridRef.current) {
        gridRef.current.animateBreach('External', scenario.targetNode, scenario.attack_type);
      }

      // Initial Log
      setLogs(prev => [...prev, {
        event_type: 'sim_start',
        log_message: `EXECUTING PROTOCOL: ${scenario.attack_type.toUpperCase()}...`,
        severity: 'medium',
        created_at: new Date().toISOString()
      }]);

      // Start rapid log streaming
      logStreamRef.current = setInterval(() => {
        const tpl = getLogTemplate(generatedIp);
        setLogs(prev => [...prev, {
          event_type: tpl.type,
          log_message: tpl.msg,
          source_ip: generatedIp,
          severity: 'high',
          created_at: new Date().toISOString()
        }]);
      }, Math.floor(Math.random() * 200) + 100); // 100-300ms

      // Fetch simulation payload (for alerts)
      const result = await simulationService.runScenario(scenario.attack_type);

      // Show alerts after a short delay
      setTimeout(() => {
        if (result.alerts) setActiveAnomalies(result.alerts);
      }, 3000);

    } catch (err) {
      console.error('Simulation failed:', err);
      setLogs(prev => [...prev, { event_type: 'sys_error', log_message: `Error: ${err.message}`, severity: 'critical', created_at: new Date().toISOString() }]);
      setIsSimulating(false);
      clearInterval(logStreamRef.current);
      if (gridRef.current) gridRef.current.resetGrid();
    }
  };

  const stopBreach = () => {
    clearInterval(logStreamRef.current);
    setIsSimulating(false);
    setIsNeutralized(true);
    if (gridRef.current) gridRef.current.resetGrid();
    
    setLogs(prev => {
      const finalLogs = [...prev, {
        event_type: 'sys_sec',
        log_message: `THREAT_NEUTRALIZED. Mitigation protocol successful.`,
        severity: 'info',
        created_at: new Date().toISOString()
      }];

      // Persist logs to Supabase in the background
      if (attemptIdRef.current) {
        logService.saveLogs(attemptIdRef.current, finalLogs).catch(e =>
          console.warn('Log persistence failed:', e.message)
        );
      }

      return finalLogs;
    });

    // Wait 3 seconds, then replace the grid with the Quiz
    setTimeout(() => {
      setShowAssessment(true);
    }, 3000);
  };

  const handleMitigation = () => {
    if (!tacticInput) return;
    
    let success = false;
    if (attackType === 'brute_force' && tacticInput === 'Block Source IP') success = true;
    else if (attackType === 'sqli' && (tacticInput === 'Deploy Web Application Firewall (WAF)' || tacticInput === 'Enforce Parameterized Queries')) success = true;
    else if (attackType === 'port_scan' && tacticInput === 'Block Source IP') success = true;

    if (success) {
      stopBreach();
    } else {
      setLogs(prev => [...prev, { event_type: 'fw_error', log_message: `Mitigation failed: ${tacticInput} is ineffective against this attack vector.`, severity: 'low', created_at: new Date().toISOString() }]);
    }
  };

  const handleEndSimulation = () => {
    // Legacy support for manual click, though now it's automated.
    if (isNeutralized && !showAssessment) {
      setShowAssessment(true);
    } else if (!isNeutralized) {
      navigate('/dashboard');
    }
  };

  const handleQuizSubmit = async (resultData) => {
    try {
      await assessmentService.submitResult(resultData);
    } catch (err) {}
    navigate('/dashboard');
  };

  if (!scenario) return null;

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <Sidebar profile={profile} onSignOut={onSignOut} currentPage="simulations" navLoading={navLoading} />

      <main className="ml-56 p-6 relative z-10 flex flex-col h-screen">
        <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-center mb-6 shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-cyan-500/10 text-cyan-600 hover:text-cyan-400 transition-colors border border-transparent hover:border-cyan-500/30">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-black tracking-tighter uppercase text-white">
                SIMULATION <span className="neon-text-cyan">ENVIRONMENT</span>
              </h1>
              <p className="terminal-font text-[9px] text-cyan-800 uppercase tracking-[0.3em]">
                Active Scenario // {scenario.title}
              </p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <span className={`terminal-font text-[9px] uppercase px-2 py-1 border ${threatPalette.chip} ${threatPalette.glow}`}>
              THREAT_{scenario.difficulty.toUpperCase()}
            </span>
            <span className="terminal-font text-[9px] uppercase px-2 py-1 border border-cyan-500/30 text-cyan-400 bg-cyan-950/20 flex items-center gap-1">
              <Terminal className="w-3 h-3" /> STREAM
            </span>
            <span className="terminal-font text-[9px] uppercase px-2 py-1 border border-purple-500/30 text-purple-300 bg-purple-950/20 flex items-center gap-1">
              <Crosshair className="w-3 h-3" /> LOCK
            </span>
          </div>
        </motion.header>

        <div className="flex-1 grid grid-cols-12 gap-6 min-h-0">
          
          {/* Left Column: Briefing & Alerts */}
          <section className="col-span-12 xl:col-span-3 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-2">
            <div className="glass-panel p-6 border-cyan-500/30 shrink-0 relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-70" />
              <div className="flex items-center gap-3 mb-4 border-b border-cyan-500/20 pb-3">
                <Shield className="w-5 h-5 text-cyan-400" />
                <h2 className="terminal-font text-xs font-bold uppercase text-cyan-400 tracking-widest">Mission Briefing</h2>
              </div>
              
              <h3 className="text-xl font-bold mb-2 uppercase">{scenario.title}</h3>
              <p className="text-sm text-gray-400 mb-6 leading-relaxed">{scenario.description}</p>
              
              <div className="space-y-4 border-t border-cyan-500/10 pt-4">
                <div className="flex justify-between items-center">
                  <span className="terminal-font text-[10px] text-cyan-800">THREAT_LEVEL:</span>
                  <span className={`terminal-font text-[10px] font-bold ${scenario.difficulty === 'Advanced' ? 'text-red-500' : scenario.difficulty === 'Intermediate' ? 'text-amber-500' : 'text-green-500'}`}>{scenario.difficulty.toUpperCase()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="terminal-font text-[10px] text-cyan-800">ATTACK_VECTOR:</span>
                  <span className="terminal-font text-[10px] text-cyan-400 uppercase">{scenario.attack_type}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="terminal-font text-[10px] text-cyan-800">TARGET_NODE:</span>
                  <span className="terminal-font text-[10px] text-cyan-400 uppercase">{scenario.nodeName}</span>
                </div>
              </div>
              <div className="mt-4 h-1 bg-cyan-950/40 overflow-hidden">
                <motion.div
                  className={`h-full ${scenario.difficulty === 'Advanced' ? 'bg-red-500' : scenario.difficulty === 'Intermediate' ? 'bg-amber-500' : 'bg-green-500'}`}
                  initial={{ width: 0 }}
                  animate={{ width: scenario.difficulty === 'Advanced' ? '92%' : scenario.difficulty === 'Intermediate' ? '68%' : '42%' }}
                  transition={{ duration: 0.8 }}
                />
              </div>

              <div className="mt-8">
                <button 
                  onClick={handleLaunchSimulation}
                  disabled={isSimulating || isNeutralized}
                  className="btn-cyber w-full py-4 flex justify-center items-center gap-2"
                >
                  {isSimulating ? (
                    <span className="animate-pulse">EXECUTING ATTACK...</span>
                  ) : isNeutralized ? (
                    'SIMULATION CONCLUDED'
                  ) : (
                    <>LAUNCH SIMULATION <Activity className="w-4 h-4" /></>
                  )}
                </button>

                {isNeutralized && (
                  <button onClick={handleEndSimulation} className="btn-cyber !bg-cyan-500/20 !border-cyan-400 !text-cyan-400 w-full py-3 mt-4 text-[10px] shadow-[0_0_15px_rgba(0,243,255,0.2)]">
                    CONCLUDE & ASSESS //
                  </button>
                )}
              </div>
            </div>

            {/* Alert Panel */}
            <AnimatePresence>
              {activeAnomalies.length > 0 && !isNeutralized && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                  <AlertPanel alerts={activeAnomalies} onClear={() => {}} hideClearButton={true} />
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Right Column: Grid, IR Panel, and Logs */}
          <section className="col-span-12 xl:col-span-9 flex flex-col gap-6 min-h-0 relative">
            <div className="absolute inset-0 rounded-sm overflow-hidden opacity-65">
              <CybercoreBackground beamCount={56} />
            </div>
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="glass-panel border-cyan-500/30 px-3 py-2 flex items-center justify-between">
                <span className="terminal-font text-[9px] text-cyan-700 uppercase">Signal Integrity</span>
                <span className="terminal-font text-[11px] text-cyan-400 font-bold">{isNeutralized ? '100%' : isSimulating ? '47%' : '88%'}</span>
              </div>
              <div className="glass-panel border-fuchsia-500/30 px-3 py-2 flex items-center justify-between">
                <span className="terminal-font text-[9px] text-fuchsia-300/80 uppercase">Malicious Origin</span>
                <span className="terminal-font text-[11px] text-fuchsia-300 font-bold">{maliciousIp || 'PENDING'}</span>
              </div>
              <div className="glass-panel border-emerald-500/30 px-3 py-2 flex items-center justify-between">
                <span className="terminal-font text-[9px] text-emerald-300/80 uppercase">Grid State</span>
                <span className={`terminal-font text-[11px] font-bold ${isNeutralized ? 'text-emerald-300' : isSimulating ? 'text-amber-300' : 'text-cyan-300'}`}>
                  {isNeutralized ? 'SECURED' : isSimulating ? 'UNDER ATTACK' : 'STANDBY'}
                </span>
              </div>
            </div>
            <AnimatePresence mode="wait">
              {showAssessment ? (
                <motion.div 
                  key="assessment"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full h-full flex flex-col items-center justify-center relative z-10"
                >
                  <Quiz 
                    quiz={quizzes[scenario.attack_type]} 
                    scenarioId={scenario.id}
                    onSubmit={handleQuizSubmit}
                    profileName={profile?.full_name}
                  />
                </motion.div>
              ) : (
                <motion.div 
                  key="grid-view"
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.5 }}
                  className="flex flex-col h-full gap-6 relative z-10"
                >
                  {/* The actual D3 Network Grid */}
                  <div className="flex-1 min-h-[300px]">
                    <NetworkGrid ref={gridRef} />
                  </div>
                  
                  {/* Bottom Row: Logs and Incident Response */}
                  <div className="grid grid-cols-12 gap-6 h-72 shrink-0">
                    {/* Log Console */}
                    <div className="col-span-12 lg:col-span-8">
                      <LogConsole logs={logs} />
                    </div>

                    {/* Incident Response Panel */}
                    <div className="col-span-12 lg:col-span-4 glass-panel border-amber-500/30 flex flex-col overflow-hidden relative">
                      <div className="absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b from-amber-500/0 via-amber-400 to-amber-500/0" />
                      <div className="bg-amber-950/20 px-4 py-2 flex items-center gap-2 border-b border-amber-500/20">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        <span className="terminal-font text-[10px] uppercase tracking-widest text-amber-500">
                          Incident Response
                        </span>
                      </div>
                
                <div className="p-4 flex-1 overflow-y-auto space-y-6">
                  {isNeutralized ? (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <Shield className="w-12 h-12 text-green-500 mb-4" />
                      <p className="terminal-font text-xs text-green-400 uppercase tracking-widest">Threat Neutralized</p>
                      <p className="text-[10px] text-gray-500 mt-2">Grid secured. Proceed to assessment.</p>
                    </div>
                  ) : (
                    <>
                      {/* Tactic Dropdown */}
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 terminal-font text-[10px] text-amber-600 uppercase">
                          <Server className="w-3 h-3" /> Select Mitigation Tactic
                        </label>
                        <div className="flex flex-col gap-3">
                          <select 
                            value={tacticInput}
                            onChange={(e) => setTacticInput(e.target.value)}
                            className="input-cyber w-full !border-amber-500/30 focus:!border-amber-500 appearance-none bg-black"
                            disabled={!isSimulating}
                          >
                            <option value="">-- SELECT TACTIC --</option>
                            <option value="Block Source IP">Block Source IP</option>
                            <option value="Isolate Node">Isolate Node</option>
                            <option value="Reset SSH Keys">Reset SSH Keys</option>
                            <option value="Deploy Web Application Firewall (WAF)">Deploy Web Application Firewall (WAF)</option>
                            <option value="Enforce Parameterized Queries">Enforce Parameterized Queries</option>
                          </select>
                          <button 
                            onClick={handleMitigation}
                            disabled={!isSimulating || !tacticInput}
                            className="btn-cyber !bg-amber-950/50 !border-amber-500/30 hover:!bg-amber-900/50 text-amber-500 disabled:opacity-30 w-full"
                          >
                            EXECUTE TACTIC
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </main>
    </div>
  );
};

export default SimulationView;
