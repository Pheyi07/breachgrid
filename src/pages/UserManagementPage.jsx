import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Users as UsersIcon } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { fetchUserDirectory, fetchRolesList } from '../services/adminDirectoryService';
import Sidebar from '../components/Sidebar';

const ConfirmModal = ({ title, body, loading, onCancel, onConfirm, confirmDanger }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 bg-black/80 z-[120] flex items-center justify-center p-4 backdrop-blur-sm"
  >
    <motion.div layout className="glass-panel border border-cyan-500/40 w-full max-w-md p-6 space-y-4 relative z-10">
      <h3 className="terminal-font text-sm text-cyan-400 uppercase tracking-widest">{title}</h3>
      <div className="text-xs terminal-font text-gray-300">{body}</div>
      <div className="flex gap-3 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-cyan-500/30 text-cyan-400 text-[10px] terminal-font uppercase tracking-widest hover:bg-cyan-500/10"
        >
          Abort
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className={`px-4 py-2 text-[10px] terminal-font uppercase tracking-widest border ${
            confirmDanger ? 'border-red-500 text-red-400 hover:bg-red-500/10' : 'border-cyan-500 text-cyan-300 hover:bg-cyan-500/10'
          } disabled:opacity-50`}
        >
          {loading ? 'EXECUTING...' : 'Confirm'}
        </button>
      </div>
    </motion.div>
  </motion.div>
);

const UserManagementPage = ({ profile, onSignOut, navLoading }) => {
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [roleChangeTarget, setRoleChangeTarget] = useState(null);
  const [pendingRoleId, setPendingRoleId] = useState(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [usersRefreshKey, setUsersRefreshKey] = useState(0);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, dir] = await Promise.all([fetchRolesList(), fetchUserDirectory()]);
      setRoles(r);
      setUsers(dir);
    } catch (e) {
      setError(e.message || 'Failed to load directory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const superAdminCount = useMemo(() => users.filter((u) => u.role === 'super_admin').length, [users]);

  const openRoleChange = (userRow, nextRoleId) => {
    setRoleChangeTarget(userRow);
    setPendingRoleId(nextRoleId);
  };

  const confirmRoleChange = async () => {
    if (!roleChangeTarget || !pendingRoleId) return;
    const target = roleChangeTarget;
    const nextRole = roles.find((r) => r.id === pendingRoleId);
    if (!nextRole) return;

    if (target.id === profile?.id) {
      setError('Cannot change your own role from this console.');
      setRoleChangeTarget(null);
      setPendingRoleId(null);
      setUsersRefreshKey((k) => k + 1);
      return;
    }

    if (target.role === 'super_admin' && nextRole.name !== 'super_admin' && superAdminCount <= 1) {
      setError('Cannot demote the last super_admin.');
      setRoleChangeTarget(null);
      setPendingRoleId(null);
      setUsersRefreshKey((k) => k + 1);
      return;
    }

    setRoleSaving(true);
    setError(null);
    try {
      const { error: upErr } = await supabase.from('profiles').update({ role_id: pendingRoleId, role: nextRole.name }).eq('id', target.id);
      if (upErr) throw upErr;
      setSuccess(`Role updated for ${target.email || target.full_name || target.id}.`);
      setRoleChangeTarget(null);
      setPendingRoleId(null);
      await loadAll();
      setUsersRefreshKey((k) => k + 1);
    } catch (e) {
      setError(e.message || 'Role update failed (check RLS / business rules).');
    } finally {
      setRoleSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <Sidebar profile={profile} onSignOut={onSignOut} currentPage="user-management" navLoading={navLoading} />

      <main className="ml-56 p-6 relative z-10 max-w-[1200px] mx-auto space-y-6">
        <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="border-b border-cyan-500/20 pb-6">
          <div className="flex items-center gap-2">
            <UsersIcon className="w-7 h-7 text-cyan-400" />
            <div>
              <h1 className="text-3xl font-black italic tracking-tighter uppercase">
                <span className="neon-text-cyan">USER</span>
                <span className="text-white">_MANAGEMENT</span>
              </h1>
              <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-[0.28em] mt-1">
                Identity directory // super admin only
              </p>
            </div>
          </div>
        </motion.header>

        {error && (
          <div className="bg-red-900/25 border border-red-500/50 p-3 text-[11px] terminal-font text-red-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>[ ERROR ] {error}</span>
          </div>
        )}
        {success && (
          <div className="bg-emerald-900/25 border border-emerald-400/40 p-3 text-[11px] terminal-font text-emerald-300">[ SYNC ] {success}</div>
        )}

        {loading ? (
          <div className="glass-panel border border-cyan-500/25 p-8 text-center terminal-font text-cyan-600 animate-pulse">LOADING_DIRECTORY...</div>
        ) : (
          <section className="glass-panel overflow-hidden border border-cyan-500/25 rounded-lg">
            <div className="px-6 py-4 border-b border-cyan-500/15 flex items-center gap-2">
              <UsersIcon className="w-5 h-5 text-cyan-400" />
              <h2 className="terminal-font text-xs tracking-[0.2em] uppercase text-cyan-500">Identities & Roles</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[720px] w-full text-[11px] terminal-font border-collapse">
                <thead>
                  <tr className="bg-cyan-950/35 text-[9px] uppercase tracking-[0.2em] text-cyan-700">
                    <th className="py-3 px-4 text-left">Operator</th>
                    <th className="py-3 px-4 text-left">Email</th>
                    <th className="py-3 px-4 text-left">Current Role</th>
                    <th className="py-3 px-4 text-left">Reassign</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t border-cyan-500/10">
                      <td className="py-3 px-4 text-white">{u.full_name || '—'}</td>
                      <td className="py-3 px-4 text-cyan-200/80">{u.email || '—'}</td>
                      <td className="py-3 px-4 text-cyan-500 uppercase text-[10px]">{u.role}</td>
                      <td className="py-3 px-4">
                        <select
                          key={`${u.id}-${usersRefreshKey}`}
                          className="bg-black/60 border border-cyan-500/30 text-[10px] px-2 py-1 text-cyan-100 focus:outline-none focus:border-cyan-400"
                          defaultValue={u.role_id || ''}
                          disabled={u.id === profile?.id}
                          onChange={(e) => {
                            const next = e.target.value;
                            if (!next || next === (u.role_id || '')) return;
                            openRoleChange(u, next);
                          }}
                        >
                          <option value="">—</option>
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                        {u.id === profile?.id && <span className="block text-[9px] text-cyan-800 mt-1">SELF_LOCK</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <AnimatePresence>
        {roleChangeTarget && (
          <ConfirmModal
            key="role-change"
            title="AUTHORIZE ROLE TRANSFER"
            body={
              pendingRoleId ? (
                <div className="space-y-2">
                  <p>
                    CONFIRM ASSIGNMENT TO{' '}
                    <span className="text-emerald-300">{roles.find((r) => r.id === pendingRoleId)?.name}</span>
                    {' // '}
                    OPERATOR{' '}
                    <span className="text-emerald-300">{roleChangeTarget.email || roleChangeTarget.full_name}</span>
                  </p>
                  <p className="text-cyan-800 text-[10px]">
                    DATABASE TRIGGERS ENFORCE LAST SUPER_ADMIN PROTECTION AND BLOCK SELF_ROLE MUTATION.
                  </p>
                </div>
              ) : null
            }
            loading={roleSaving}
            onCancel={() => {
              setRoleChangeTarget(null);
              setPendingRoleId(null);
              setUsersRefreshKey((k) => k + 1);
            }}
            onConfirm={confirmRoleChange}
            confirmDanger={
              !!(
                roleChangeTarget &&
                pendingRoleId &&
                roles.find((r) => r.id === pendingRoleId)?.name !== roleChangeTarget.role
              )
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserManagementPage;
