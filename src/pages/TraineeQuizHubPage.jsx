import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Lock, CheckCircle2, ArrowLeft } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Quiz from '../components/Quiz';
import { SCENARIOS } from '../data/scenarios';
import { quizzes } from '../data/quizzes';
import { assessmentService } from '../services/assessmentService';

const TraineeQuizHubPage = ({ profile, onSignOut, navLoading }) => {
  const navigate = useNavigate();
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [activeScenario, setActiveScenario] = useState(null);

  const handleOpenQuiz = (scenario) => {
    const quiz = quizzes[scenario.attack_type];
    if (quiz) {
      setActiveQuiz(quiz);
      setActiveScenario(scenario);
    } else {
      // No quiz available — send to simulation to unlock
      navigate(`/simulation/${scenario.attack_type}`);
    }
  };

  const handleQuizSubmit = async (resultData) => {
    try {
      await assessmentService.submitResult(resultData);
    } catch (err) {
      console.warn('Quiz result save error:', err.message);
    }
    setActiveQuiz(null);
    setActiveScenario(null);
  };

  const handleBack = () => {
    setActiveQuiz(null);
    setActiveScenario(null);
  };

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <Sidebar profile={profile} onSignOut={onSignOut} currentPage="quiz" navLoading={navLoading} />

      <main className="ml-56 p-6 relative z-10 max-w-3xl mx-auto">
        <AnimatePresence mode="wait">
          {activeQuiz ? (
            <motion.div
              key="quiz-active"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="py-4"
            >
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-2 mb-6 text-cyan-600 hover:text-cyan-400 transition-colors terminal-font text-[10px] uppercase tracking-widest"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Quiz Hub
              </button>
              <Quiz
                quiz={activeQuiz}
                scenarioId={activeScenario.id}
                onSubmit={handleQuizSubmit}
                profileName={profile?.full_name}
              />
            </motion.div>
          ) : (
            <motion.div
              key="quiz-list"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              <motion.header
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 border-b border-cyan-500/10 pb-6 flex items-end gap-3"
              >
                <ClipboardList className="w-8 h-8 text-cyan-500" />
                <div>
                  <h1 className="text-2xl font-black tracking-tighter uppercase">
                    <span className="neon-text-cyan">ASSESSMENT</span>
                    <span className="text-white">_QUIZ</span>
                  </h1>
                  <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-[0.28em] mt-1">
                    Test your knowledge on each attack scenario
                  </p>
                </div>
              </motion.header>

              <ul className="space-y-3">
                {SCENARIOS.map((s, idx) => {
                  const hasQuiz = !!quizzes[s.attack_type];
                  return (
                    <motion.li
                      key={s.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 * idx }}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenQuiz(s)}
                        className="w-full text-left glass-panel border border-cyan-500/15 p-4 hover:border-cyan-500/40 transition-colors group"
                      >
                        <div className="flex justify-between gap-4 items-start">
                          <div>
                            <h2 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">{s.title}</h2>
                            <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest mt-1">
                              {s.difficulty} // {s.attack_type}
                            </p>
                          </div>
                          <span className="terminal-font text-[9px] text-cyan-500 uppercase shrink-0 flex items-center gap-1">
                            {hasQuiz ? (
                              <><CheckCircle2 className="w-3 h-3" /> Take quiz →</>
                            ) : (
                              <><Lock className="w-3 h-3" /> Run simulation first</>
                            )}
                          </span>
                        </div>
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default TraineeQuizHubPage;
