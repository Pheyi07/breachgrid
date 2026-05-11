import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Clock,
  Activity,
  User,
  LogOut,
  ChevronRight,
  Shield,
  KeyRound,
  Crosshair,
  ScrollText,
  ClipboardList,
  UserCircle,
  Users,
  Settings,
} from 'lucide-react';
import { normalizeRole } from '../utils/rbac';

function navTierFromProfile(profile) {
  if (!profile) return 'trainee';
  const raw = profile.role;
  if (raw == null || String(raw).trim() === '') return 'trainee';
  return normalizeRole(raw);
}

/**
 * Navigation uses Supabase `profiles.role` only (via enriched `profile.role`). No localStorage.
 * trainee → trainee links only. admin → + Admin Overwatch. super_admin → + staff console links.
 */
const Sidebar = ({ profile, onSignOut, currentPage = 'dashboard', navLoading = false }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = useMemo(() => {
    if (navLoading || !profile) {
      return [];
    }

    const tier = navTierFromProfile(profile);
    const items = [];

    items.push({ id: 'dashboard', label: 'DASHBOARD', href: '/dashboard', icon: Activity });
    items.push({ id: 'simulations', label: 'SIMULATIONS', href: '/simulations', icon: Crosshair });
    items.push({ id: 'logs', label: 'LOGS', href: '/logs', icon: ScrollText });
    items.push({ id: 'quiz', label: 'QUIZ', href: '/quiz', icon: ClipboardList });
    items.push({ id: 'results', label: 'RESULTS / PROFILE', href: '/results', icon: UserCircle });

    if (tier === 'trainee') {
      return items;
    }

    if (tier === 'admin' || tier === 'super_admin') {
      items.push({ id: 'admin', label: 'ADMIN OVERWATCH', href: '/admin', icon: Shield });
    }

    if (tier === 'super_admin') {
      items.push(
        {
          id: 'roles-permissions',
          label: 'ROLES & PERMISSIONS',
          href: '/admin/roles-permissions',
          icon: KeyRound,
        },
        {
          id: 'user-management',
          label: 'USER MANAGEMENT',
          href: '/admin/users',
          icon: Users,
        },
        {
          id: 'system-settings',
          label: 'SYSTEM SETTINGS',
          href: '/admin/settings',
          icon: Settings,
        }
      );
    }

    return items;
  }, [profile, navLoading]);

  const roleLabel = navTierFromProfile(profile).replace(/_/g, ' ');

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-56 bg-black/60 backdrop-blur-xl border-r border-cyan-500/10 z-40 flex flex-col">
      <div className="p-5 border-b border-cyan-500/10">
        <h1 className="text-lg font-black tracking-tighter italic">
          <span className="neon-text-cyan">BREACH</span>
          <span className="text-white">GRID</span>
        </h1>
        <p className="terminal-font text-[8px] text-cyan-800 uppercase tracking-[0.2em] mt-1">v1.0.5 // Neural Sim</p>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        {navLoading || !profile ? (
          <div className="px-5 py-6 terminal-font text-[9px] text-cyan-700 uppercase tracking-widest animate-pulse">
            Resolving access…
          </div>
        ) : (
          navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <motion.div key={item.id} whileHover={{ x: 3 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
                <Link
                  to={item.href}
                  className={`flex items-center gap-3 px-5 py-3 text-[10px] terminal-font uppercase tracking-widest transition-all group relative ${
                    isActive ? 'text-cyan-400 bg-cyan-500/10' : 'text-gray-600 hover:text-cyan-500 hover:bg-white/[0.02]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-nav-indicator"
                      className="absolute left-0 top-0 bottom-0 w-[2px] bg-cyan-500 shadow-[0_0_10px_rgba(0,243,255,0.5)]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="leading-snug">{item.label}</span>
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, x: -3 }}
                      animate={{ opacity: 0.5, x: 0 }}
                      transition={{ duration: 0.25 }}
                      className="ml-auto"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </motion.div>
                  )}
                </Link>
              </motion.div>
            );
          })
        )}
      </nav>

      <div className="px-5 py-3 border-t border-cyan-500/10">
        <div className="flex items-center gap-2 text-cyan-800 terminal-font text-[9px]">
          <Clock className="w-3 h-3" />
          <span className="tabular-nums">{time.toLocaleTimeString()}</span>
        </div>
        <div className="text-[8px] text-cyan-900 terminal-font mt-0.5">
          {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>

      <div className="p-4 border-t border-cyan-500/10">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-cyan-500" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-bold text-white truncate">{profile?.full_name || 'UNKNOWN'}</div>
            <div className="text-[8px] text-cyan-800 terminal-font uppercase truncate">{roleLabel}</div>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 py-2 text-[9px] terminal-font text-gray-600 hover:text-red-400 uppercase tracking-widest border border-transparent hover:border-red-500/30 transition-all"
        >
          <LogOut className="w-3 h-3" />
          Disconnect //
        </motion.button>
      </div>
    </aside>
  );
};

export default Sidebar;
