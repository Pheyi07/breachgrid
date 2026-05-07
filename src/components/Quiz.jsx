import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Award, RotateCcw, Download } from 'lucide-react';
import { generatePDFReport } from '../utils/ReportGenerator';

const Quiz = ({ quiz, scenarioId, onSubmit, profileName }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-black/40 border border-cyan-500/20">
        <div className="text-center p-8">
          <p className="text-gray-400 terminal-font text-sm">No assessment data available for this scenario.</p>
        </div>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentIdx];

  const handleSelect = (option) => {
    setAnswers({ ...answers, [currentQuestion.id]: option });
  };

  const handleNext = () => {
    if (currentIdx < quiz.questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
    } else {
      // Calculate score
      const finalScore = Object.keys(answers).reduce((acc, qId) => {
        const q = quiz.questions.find(quest => quest.id === parseInt(qId));
        return answers[qId] === q?.correctAnswer ? acc + 1 : acc;
      }, 0);
      
      setScore(finalScore);
      setSubmitted(true);
    }
  };

  const handleFinalSubmit = () => {
    onSubmit({
      score: score,
      total_questions: quiz.questions.length,
      scenario_id: scenarioId
    });
  };

  const handlePrev = () => {
    if (currentIdx > 0) setCurrentIdx(currentIdx - 1);
  };

  const getScoreColor = () => {
    const pct = (score / quiz.questions.length) * 100;
    if (pct === 100) return 'neon-text-green';
    if (pct >= 70) return 'neon-text-cyan';
    if (pct >= 50) return 'neon-text-amber';
    return 'neon-text-red';
  };

  const getScoreLabel = () => {
    const pct = (score / quiz.questions.length) * 100;
    if (pct === 100) return 'EXCEPTIONAL_PERFORMANCE';
    if (pct >= 70) return 'OPERATIONAL_SUCCESS';
    if (pct >= 50) return 'MINIMAL_REQUIREMENTS_MET';
    return 'SYSTEM_FAILURE';
  };

  const handleDownloadPDF = async () => {
    const reportData = {
      traineeName: profileName,
      scenarioTitle: quiz.title,
      score: score,
      total: quiz.questions.length,
      label: getScoreLabel(),
      questions: quiz.questions.map((q) => ({
        text: q.text,
        isCorrect: answers[q.id] === q.correctAnswer,
        userAnswer: answers[q.id]
      }))
    };
    await generatePDFReport(reportData);
  };

  // Results screen
  if (submitted) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-panel w-full max-w-2xl p-8 border-cyan-500/40"
        >
          {/* Score header */}
          <div className="text-center mb-8 border-b border-cyan-500/20 pb-6">
            <Award className={`w-12 h-12 mx-auto mb-4 ${score === quiz.questions.length ? 'text-green-500' : score >= quiz.questions.length * 0.7 ? 'text-cyan-500' : 'text-red-500'}`} />
            <h2 className="text-2xl font-black italic uppercase mb-2 text-white tracking-widest">
              Mission Complete
            </h2>
            <div className={`text-4xl font-black terminal-font ${getScoreColor()} my-4`}>
              {score} / {quiz.questions.length}
            </div>
            <span className={`terminal-font text-xs uppercase tracking-widest ${getScoreColor()}`}>
              {getScoreLabel()}
            </span>
          </div>

          {/* Per-question breakdown */}
          <div className="space-y-2 mb-8">
            <h4 className="terminal-font text-[10px] text-gray-500 uppercase tracking-widest mb-3">Threat Assessment Breakdown</h4>
            {quiz.questions.map((q, idx) => {
              const userAnswer = answers[q.id];
              const isCorrect = userAnswer === q.correctAnswer;
              return (
                <div key={q.id} className={`flex items-center gap-3 p-3 text-xs border ${isCorrect ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                  {isCorrect 
                    ? <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
                    : <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                  }
                  <div className="flex-1">
                    <p className="text-gray-300 font-medium mb-1 truncate">{q.text}</p>
                    <p className="text-gray-500 truncate text-[10px] italic">Answer: {userAnswer || 'Skipped'}</p>
                  </div>
                  <span className={`terminal-font text-[9px] font-bold ${isCorrect ? 'text-green-500' : 'text-red-500'}`}>
                    {isCorrect ? 'CORRECT' : 'FAILED'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex gap-4">
            <button 
              onClick={handleDownloadPDF}
              className="btn-cyber flex-1 py-4 flex items-center justify-center gap-2 !bg-cyan-950/30 !border-cyan-500/30 text-cyan-400 hover:!bg-cyan-900/40"
            >
              <Download className="w-4 h-4" /> DOWNLOAD AAR (PDF)
            </button>
            <button 
              onClick={handleFinalSubmit}
              className="btn-cyber flex-1 py-4 text-center text-sm font-bold shadow-[0_0_15px_rgba(0,243,255,0.2)]"
            >
              FINALIZE REPORT & RETURN //
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center">
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="glass-panel w-full max-w-3xl overflow-hidden relative border-cyan-500/40 shadow-[0_0_50px_rgba(0,243,255,0.05)]"
      >
        {/* Header */}
        <div className="bg-cyan-950/30 px-6 py-4 border-b border-cyan-500/20 flex justify-between items-center">
          <div>
            <span className="terminal-font text-[9px] text-cyan-700 uppercase tracking-widest block mb-1">
              Post-Incident Assessment // Module_v3.0
            </span>
            <h3 className="text-lg font-bold text-white tracking-tight uppercase">{quiz.title}</h3>
          </div>
          <div className="text-right">
            <span className="terminal-font text-xs text-cyan-500 font-bold">
              QUESTION {currentIdx + 1} / {quiz.questions.length}
            </span>
          </div>
        </div>

        {/* Question Area */}
        <div className="p-8 min-h-[300px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIdx}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <p className="text-lg text-gray-200 mb-8 leading-relaxed font-medium">
                {currentQuestion.text}
              </p>

              <div className="grid gap-3">
                {currentQuestion.options.map((option, idx) => (
                  <motion.button
                    key={idx}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSelect(option)}
                    className={`w-full p-4 text-left terminal-font text-sm transition-all border ${
                      answers[currentQuestion.id] === option 
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-400 shadow-[0_0_15px_rgba(0,243,255,0.15)]' 
                        : 'bg-black/40 border-cyan-500/10 text-gray-400 hover:border-cyan-500/30 hover:text-gray-200'
                    }`}
                  >
                    <span className={`mr-4 font-bold ${answers[currentQuestion.id] === option ? 'text-cyan-500' : 'text-cyan-900'}`}>
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {option}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-8 py-5 bg-black/40 flex justify-between items-center border-t border-cyan-500/10">
          <div className="flex gap-3">
            {currentIdx > 0 ? (
              <button 
                onClick={handlePrev}
                className="text-[10px] terminal-font text-cyan-800 hover:text-cyan-400 uppercase tracking-widest transition-colors flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Previous
              </button>
            ) : (
              <div />
            )}
          </div>
          <button 
            onClick={handleNext}
            disabled={!answers[currentQuestion.id]}
            className={`btn-cyber px-10 py-3 ${
              !answers[currentQuestion.id] 
                ? '!bg-gray-900 !text-gray-700 !cursor-not-allowed !border-gray-800 !shadow-none' 
                : ''
            }`}
          >
            {currentIdx === quiz.questions.length - 1 ? 'Analyze Results' : 'Next Question'}
          </button>
        </div>

        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 h-1 bg-cyan-950 w-full">
          <motion.div 
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
            initial={false}
            animate={{ width: `${((currentIdx + 1) / quiz.questions.length) * 100}%` }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>
    </div>
  );
};

export default Quiz;
