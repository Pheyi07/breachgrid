import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, KeyRound, Shield, Users as UsersIcon } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { fetchMatrixData, fetchUserDirectory } from '../services/adminDirectoryService';
import Sidebar from '../components/Sidebar';

const MATRIX_ROW_LIMIT = ['trainee', 'admin', 'super_admin'];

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

const Toggle = ({ checked, disabled, onChange }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`relative h-6 w-11 rounded-full border transition-colors ${
      checked ? 'bg-cyan-500/30 border-cyan-400' : 'bg-black/40 border-cyan-900'
    } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
    aria-pressed={checked}
  >
    <span className={`absolute top-0.5 left-0.5 h-[18px] w-[18px] rounded-full bg-cyan-400 transition-transform shadow-[0_0_12px_rgba(0,243,255,0.6)] ${checked ? 'translate-x-5' : ''}`} />
  </button>
);

const RolesPermissionsPage = ({ profile, onSignOut, navLoading }) => {
  const [matrix, setMatrix] = useState({ roles: [], permissions: [], rolePermissions: [] });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [matrixBusyId, setMatrixBusyId] = useState(null);
  const [roleChangeTarget, setRoleChangeTarget] = useState(null);
  const [pendingRoleId, setPendingRoleId] = useState(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [usersRefreshKey, setUsersRefreshKey] = useState(0);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, dir] = await Promise.all([fetchMatrixData(), fetchUserDirectory()]);
      setMatrix(m);
      setUsers(dir);
    } catch (e) {
      setError(e.message || 'Failed to load authorization matrix');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const linkSet = useMemo(() => {
    const s = new Set();
    matrix.rolePermissions.forEach((rp) => s.add(`${rp.role_id}:${rp.permission_id}`));
    return s;
  }, [matrix.rolePermissions]);

  const superAdminCount = useMemo(() => users.filter((u) => u.role === 'super_admin').length, [users]);

  const handleTogglePermission = async (roleRecord, permissionId, enabled) => {
    if (roleRecord?.name === 'super_admin') return;
    const key = `${roleRecord.id}:${permissionId}`;
    setMatrixBusyId(key);
    setError(null);
    setSuccess(null);
    try {
      if (enabled) {
        const { error: insErr } = await supabase.from('role_permissions').insert({ role_id: roleRecord.id, permission_id: permissionId });
        if (insErr) throw insErr;
      } else {
        const { error: delErr } = await supabase.from('role_permissions').delete().eq('role_id', roleRecord.id).eq('permission_id', permissionId);
        if (delErr) throw delErr;
      }
      const { data: links, error: linkErr } = await supabase.from('role_permissions').select('*');
      if (linkErr) throw linkErr;
      setMatrix((prev) => ({ ...prev, rolePermissions: links || [] }));
      setSuccess('Permission matrix updated.');
    } catch (e) {
      setError(e.message || 'Permission update blocked by policy or network');
    } finally {
      setMatrixBusyId(null);
    }
  };

  const openRoleChange = (userRow, nextRoleId) => {
    setRoleChangeTarget(userRow);
    setPendingRoleId(nextRoleId);
  };

  const confirmRoleChange = async () => {
    if (!roleChangeTarget || !pendingRoleId) return;
    const target = roleChangeTarget;
    const nextRole = matrix.roles.find((r) => r.id === pendingRoleId);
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
      <Sidebar profile={profile} onSignOut={onSignOut} currentPage="roles-permissions" navLoading={navLoading} />

      <main className="ml-56 p-6 relative z-10 max-w-[1600px] mx-auto space-y-8">
        <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="border-b border-cyan-500/20 pb-6">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-3xl font-black italic tracking-tighter uppercase">
                <span className="neon-text-cyan">ROLES</span>
                <span className="text-white">_</span>
                <span className="text-cyan-200">&amp;</span>
                <span className="text-white">PERMISSIONS</span>
              </h1>
              <p className="terminal-font text-[10px] text-cyan-800 uppercase tracking-[0.28em] mt-2">Super admin control plane // RLS enforced</p>
            </div>
            <div className="flex items-center gap-2 text-[10px] terminal-font text-cyan-700 border border-cyan-900/70 px-3 py-2">
              <KeyRound className="w-3.5 h-3.5" />
              <span>MATRIX_LOCK: SUPER_ROLE_ONLY</span>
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
          <div className="glass-panel border border-cyan-500/25 p-8 text-center terminal-font text-cyan-600 animate-pulse">LOADING_ACCESS_GRAPH...</div>
        ) : (
          <>
            <section className="glass-panel overflow-x-auto border border-cyan-500/25 rounded-lg">
              <div className="px-6 py-4 border-b border-cyan-500/15 flex items-center gap-2">
                <Shield className="w-5 h-5 text-cyan-400" />
                <h2 className="terminal-font text-xs tracking-[0.2em] uppercase text-cyan-500">Capability Matrix</h2>
              </div>
              <table className="min-w-[900px] w-full text-[11px] terminal-font border-collapse">
                <thead>
                  <tr className="bg-cyan-950/35 text-[9px] uppercase tracking-[0.2em] text-cyan-700">
                    <th className="py-4 px-4 text-left sticky left-0 bg-[#071016]/96 backdrop-blur-xl">Permission</th>
                    {matrix.roles
                      .filter((r) => MATRIX_ROW_LIMIT.includes(r.name))
                      .map((r) => (
                        <th key={r.id} className="py-4 px-3 text-center min-w-[120px]">
                          {r.name}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {matrix.permissions.map((perm) => (
                    <tr key={perm.id} className="border-t border-cyan-500/10 hover:bg-cyan-500/[0.04]">
                      <td className="py-4 px-4 sticky left-0 bg-[#04080c]/94 backdrop-blur-xl text-[10px] text-gray-300">
                        <span className="block text-emerald-200/90 font-bold">{perm.name}</span>
                        <span className="block text-[9px] text-cyan-800 mt-1">{perm.description}</span>
                      </td>
                      {matrix.roles
                        .filter((r) => MATRIX_ROW_LIMIT.includes(r.name))
                        .map((role) => {
                          const enabled = linkSet.has(`${role.id}:${perm.id}`);
                          const busy = matrixBusyId === `${role.id}:${perm.id}`;
                          const lockedSuper = role.name === 'super_admin';
                          return (
                            <td key={role.id + perm.id} className="py-3 px-4 text-center align-middle">
                              <div className="flex flex-col items-center gap-1">
                                <Toggle
                                  checked={lockedSuper ? true : enabled}
                                  disabled={busy || lockedSuper}
                                  onChange={(next) => handleTogglePermission(role, perm.id, next)}
                                />
                                {lockedSuper && <span className="text-[8px] text-cyan-900 uppercase tracking-tighter">inherits all</span>}
                              </div>
                            </td>
                          );
                        })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-6 py-3 bg-black/35 border-t border-cyan-500/10 text-[9px] text-cyan-800 terminal-font">
                TOGGLES_ISSUE_RPC_TO_SUPABASE // Row Level Security (RLS): only authenticated super_admin may mutate linkage rows.
              </div>
            </section>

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
                            {matrix.roles.map((r) => (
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

            <div className="text-[10px] terminal-font text-gray-600">
              Need the first super admin? Execute SQL manually in Supabase (see migration header comment).
            </div>
          </>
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
                    <span className="text-emerald-300">{matrix.roles.find((r) => r.id === pendingRoleId)?.name}</span>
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
                matrix.roles.find((r) => r.id === pendingRoleId)?.name !== roleChangeTarget.role
              )
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default RolesPermissionsPage;
