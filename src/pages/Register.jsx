import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Mail, User, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';

const PASSWORD_RULES = [
  { key: 'length', label: 'Minimum 8 characters', test: (password) => password.length >= 8 },
  { key: 'upper', label: 'At least 1 uppercase letter', test: (password) => /[A-Z]/.test(password) },
  { key: 'lower', label: 'At least 1 lowercase letter', test: (password) => /[a-z]/.test(password) },
  { key: 'number', label: 'At least 1 number', test: (password) => /[0-9]/.test(password) },
  { key: 'special', label: 'At least 1 special character', test: (password) => /[^A-Za-z0-9]/.test(password) },
];

const Register = () => {
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);

  const getPasswordStrength = (pw) => {
    if (!pw) return { label: '', color: '', width: '0%' };
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const levels = [
      { label: 'WEAK', color: 'bg-red-500', width: '20%' },
      { label: 'FAIR', color: 'bg-amber-500', width: '40%' },
      { label: 'MODERATE', color: 'bg-yellow-500', width: '60%' },
      { label: 'STRONG', color: 'bg-cyan-500', width: '80%' },
      { label: 'EXCELLENT', color: 'bg-green-500', width: '100%' },
    ];
    return levels[Math.min(score, 4)];
  };

  const ruleChecks = PASSWORD_RULES.map((rule) => ({
    ...rule,
    passed: rule.test(formData.password),
  }));
  const isPasswordValid = ruleChecks.every((rule) => rule.passed);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    if (formData.password !== formData.confirmPassword) {
      setError('Passcodes do not match.');
      setLoading(false);
      return;
    }
    setTouchedPassword(true);
    if (!isPasswordValid) {
      setError('Access code does not meet all security requirements. Please satisfy each rule below.');
      setLoading(false);
      return;
    }
    try {
      await authService.signUp(formData.email, formData.password, formData.fullName);
      window.location.href = '/login';
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const strength = getPasswordStrength(formData.password);

  return (
    <div className="min-h-screen flex items-center justify-center bg-transparent p-4 relative">
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5 }} className="glass-panel w-full max-w-md p-8 relative z-10 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent shadow-[0_0_15px_rgba(0,243,255,0.5)]" />
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-cyan-500/10 animate-scan" />
        </div>

        <header className="text-center mb-6">
          <h1 className="text-3xl font-black italic tracking-tighter mb-2">
            <span className="neon-text-cyan">BREACH</span><span className="text-white">GRID</span>
          </h1>
          <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-widest">New Trainee Enlistment</p>
        </header>

        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-900/20 border border-red-500/40 p-3 mb-5 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span className="text-xs text-red-400 terminal-font">[ ERROR ]: {error}</span>
          </motion.div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="flex items-center gap-2 terminal-font text-[10px] text-cyan-600 uppercase mb-1.5">
              <User className="w-3 h-3" /> Full Legal Name
            </label>
            <input id="reg-name" name="fullName" type="text" value={formData.fullName} onChange={handleChange} className="input-cyber" placeholder="J. DOE" required />
          </div>
          <div>
            <label className="flex items-center gap-2 terminal-font text-[10px] text-cyan-600 uppercase mb-1.5">
              <Mail className="w-3 h-3" /> Grid Email
            </label>
            <input id="reg-email" name="email" type="email" value={formData.email} onChange={handleChange} className="input-cyber" placeholder="trainee@grid.net" required />
          </div>
          <div>
            <label className="flex items-center gap-2 terminal-font text-[10px] text-cyan-600 uppercase mb-1.5">
              <Lock className="w-3 h-3" /> Access Code
            </label>
            <div className="relative">
              <input
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleChange}
                onBlur={() => setTouchedPassword(true)}
                className="input-cyber pr-10"
                placeholder="••••••••"
                required
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-cyan-800 hover:text-cyan-400 transition-colors">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="mt-2 rounded-md border border-cyan-500/30 bg-black/30 p-2 shadow-[0_0_18px_rgba(6,182,212,0.2)]">
              <p className="terminal-font text-[9px] text-cyan-400 uppercase tracking-wider mb-1.5">Access Code Security Policy</p>
              <div className="space-y-1.5">
                {ruleChecks.map((rule) => (
                  <div key={rule.key} className={`flex items-center gap-2 terminal-font text-[10px] ${rule.passed ? 'text-emerald-300' : 'text-red-300'}`}>
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] transition-all duration-300 ${
                        rule.passed
                          ? 'border-emerald-400 bg-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.6)]'
                          : 'border-red-400 bg-red-500/10 shadow-[0_0_8px_rgba(239,68,68,0.45)]'
                      } ${formData.password ? 'animate-pulse' : ''}`}
                    >
                      {rule.passed ? '✓' : '•'}
                    </span>
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>
              {formData.password && (
                <div className="mt-2">
                  <div className="h-1 bg-gray-800 overflow-hidden">
                    <motion.div className={`h-full ${strength.color}`} initial={{ width: 0 }} animate={{ width: strength.width }} transition={{ duration: 0.3 }} />
                  </div>
                  <span className={`terminal-font text-[9px] mt-1 block ${strength.color.replace('bg-', 'text-')}`}>{strength.label}</span>
                </div>
              )}
            </div>
            {touchedPassword && !isPasswordValid && !error && (
              <p className="terminal-font text-[9px] text-red-400 mt-1">COMPLETE_ALL_SECURITY_REQUIREMENTS</p>
            )}
          </div>
          <div>
            <label className="flex items-center gap-2 terminal-font text-[10px] text-cyan-600 uppercase mb-1.5">
              <Lock className="w-3 h-3" /> Verify Access Code
            </label>
            <input id="reg-confirm" name="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleChange} className="input-cyber" placeholder="••••••••" required />
            {formData.confirmPassword && formData.password !== formData.confirmPassword && (
              <span className="terminal-font text-[9px] text-red-500 mt-1 block">MISMATCH_DETECTED</span>
            )}
          </div>
          <button type="submit" id="reg-submit" disabled={loading} className="btn-cyber w-full py-3 mt-2 flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? <span className="animate-pulse">ENROLLING...</span> : <><span>Authorize Enlistment</span><ArrowRight className="w-3 h-3" /></>}
          </button>
        </form>

        <footer className="mt-6 text-center">
          <p className="text-[10px] text-gray-600 uppercase tracking-tighter">
            Already registered? <a href="/login" className="text-cyan-600 hover:text-cyan-400 transition-colors">Return to Login</a>
          </p>
        </footer>
        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
      </motion.div>
    </div>
  );
};

export default Register;
