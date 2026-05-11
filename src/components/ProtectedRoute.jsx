import React from 'react';
import { Navigate } from 'react-router-dom';
import { canAccessAdminConsole, normalizeRole, hasPermission } from '../utils/rbac';

/**
 * SPA route guarding — profile role comes from Supabase (loadEnrichedProfile), not localStorage.
 * Unknown/missing role is treated as trainee in rbac normalization.
 */
const ProtectedRoute = ({
  session,
  profile,
  redirectToLogin = '/login',
  forbiddenTo = '/dashboard',
  loading,
  requirePermission: permName,
  requireAdminConsole = false,
  requireSuperAdminRole = false,
  children,
}) => {
  if (loading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center terminal-font text-xs text-cyan-500 animate-pulse">
        SYNCING_CREDENTIALS...
      </div>
    );
  }

  if (!session) {
    return <Navigate to={redirectToLogin} replace />;
  }

  if (!profile) {
    return <Navigate to={redirectToLogin} replace />;
  }

  const raw = profile.role;
  const tier =
    raw == null || String(raw).trim() === '' ? 'trainee' : normalizeRole(raw);

  if (requireSuperAdminRole && tier !== 'super_admin') {
    return <Navigate to={forbiddenTo} replace />;
  }

  if (requireAdminConsole) {
    if (tier !== 'admin' && tier !== 'super_admin') {
      return <Navigate to={forbiddenTo} replace />;
    }
    if (!canAccessAdminConsole(profile)) {
      return <Navigate to={forbiddenTo} replace />;
    }
  }

  if (permName && !hasPermission(profile, permName)) {
    return <Navigate to={forbiddenTo} replace />;
  }

  return children;
};

export default ProtectedRoute;
