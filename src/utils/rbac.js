import { supabase } from '../services/supabaseClient';

/**
 * Allowed role slugs stored in profiles.role — aligns with Postgres CHECK + roles.name seed.
 */
export const VALID_ROLE_SLUGS = Object.freeze(['trainee', 'admin', 'super_admin']);

const TRAINEE_DEFAULT_PERMISSIONS = Object.freeze([
  'view_dashboard',
  'run_simulations',
  'view_logs',
  'take_quiz',
  'view_results',
]);

export const KNOWN_PERMISSIONS = [
  ...TRAINEE_DEFAULT_PERMISSIONS,
  'view_admin_dashboard',
  'manage_users',
  'manage_roles',
  'manage_permissions',
  'view_all_trainee_progress',
  'delete_logs',
  'export_reports',
];

/**
 * Single-query embed (legacy). Prefer {@link loadEnrichedProfile} — two round-trips avoid broken
 * PostgREST FK hints that can attach the wrong `roles` row and expose ADMIN_OVERWATCH to trainees.
 */
export const PROFILE_WITH_ROLE_PERMISSIONS_SELECT = `
  *,
  roles:roles!role_id (
    id,
    name,
    description,
    role_permissions (
      permissions ( name )
    )
  )
`;

/** Fetched by primary key after reading profiles.role_id — authoritative role + permissions. */
export const ROLE_WITH_PERMISSIONS_SELECT = `
  id,
  name,
  description,
  role_permissions (
    permissions ( name )
  )
`;

function sameUuid(a, b) {
  if (a == null || b == null) return false;
  return String(a).toLowerCase() === String(b).toLowerCase();
}

/**
 * Loads profile row + role row by explicit `role_id` lookup (no nested resource ambiguity).
 */
export async function loadEnrichedProfile(userId) {
  const { data: profileRow, error: pErr } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (pErr) throw pErr;
  if (!profileRow) return null;

  let roles = null;
  if (profileRow.role_id) {
    const { data: roleRow, error: rErr } = await supabase
      .from('roles')
      .select(ROLE_WITH_PERMISSIONS_SELECT)
      .eq('id', profileRow.role_id)
      .maybeSingle();
    if (rErr) throw rErr;
    roles = roleRow;
  }

  return enrichProfileRow({ ...profileRow, roles });
}

export function normalizeRole(role) {
  if (typeof role !== 'string') return 'trainee';
  const trimmed = role.trim().toLowerCase().replace(/\s+/g, '_').replace(/-/g, '_');
  return VALID_ROLE_SLUGS.includes(trimmed) ? trimmed : 'trainee';
}

/** String helpers — always default unknown/missing to trainee (never admin). */
export function isTrainee(role) {
  return normalizeRole(role ?? 'trainee') === 'trainee';
}

export function isAdmin(role) {
  return normalizeRole(role ?? 'trainee') === 'admin';
}

export function isSuperAdmin(role) {
  return normalizeRole(role ?? 'trainee') === 'super_admin';
}

/** Admin Overwatch route tier: admin or super_admin (after normalization). */
export function canAccessAdmin(role) {
  const r = normalizeRole(role ?? 'trainee');
  return r === 'admin' || r === 'super_admin';
}

export function canManageRoles(role) {
  return isSuperAdmin(role);
}

export function canManageUsers(role) {
  return isSuperAdmin(role);
}

export function canAccessSystemSettings(role) {
  return isSuperAdmin(role);
}

function extractPermissionsFromEmbed(roleJoin) {
  const names =
    roleJoin?.role_permissions
      ?.map((rp) => rp?.permissions?.name)
      ?.filter(Boolean) ?? [];
  return Array.from(new Set(names)).filter((n) => KNOWN_PERMISSIONS.includes(n));
}

/**
 * Builds the profile object consumed by routers + Sidebar.
 *
 * SECURITY (root-cause mitigation for “trainees look like admins”):
 * - Postgres may still expose a bogus profiles.role TEXT if migrations were partial or edited manually without role_id.
 * - PostgREST can theoretically return an embed that disagrees with role_id unless we reject it.
 *
 * **profiles.role** column (normalized) is the only source for client `profile.role` / navigation.
 * `role_id` is used only to load permissions when the column is `admin` and FK aligns; never to promote column to staff.
 * If **profiles.role** is `trainee` but `role_id` points at staff, treat as trainee (strip bad FK join).
 *
 * Browser localStorage/sessionStorage NEVER flows into these decisions (only remembered email elsewhere).
 */
export function enrichProfileRow(row) {
  if (!row) return null;
  const { roles: roleNested, ...rest } = row;
  let roleJoin = Array.isArray(roleNested) ? roleNested[0] : roleNested;
  const roleId = rest.role_id;
  const columnRole = normalizeRole(rest.role);

  // Drop contradictory embed payloads before computing permission sets.
  if (roleJoin && roleId && !sameUuid(roleJoin.id, roleId)) {
    console.warn('[rbac] Stripping roles embed — FK mismatch with profiles.role_id');
    roleJoin = null;
  }

  let fkTruth =
    roleId && roleJoin && sameUuid(roleJoin.id, roleId) ? normalizeRole(roleJoin.name) : null;

  if (
    fkTruth &&
    (fkTruth === 'admin' || fkTruth === 'super_admin') &&
    columnRole === 'trainee'
  ) {
    console.warn(
      '[rbac] profiles.role=trainee but role_id points at staff — session treated as trainee; run SQL to fix role_id'
    );
    roleJoin = null;
    fkTruth = null;
  }

  /**
   * `profile.role` exposed to the client = Supabase `profiles.role` column only (normalized).
   * Never promote to admin/super_admin from `role_id` alone — fixes trainees seeing Admin Overwatch when FK is wrong.
   */
  const rawRoleCol = rest.role;
  const profileRoleColumn =
    rawRoleCol == null || String(rawRoleCol).trim() === '' ? 'trainee' : normalizeRole(rawRoleCol);

  const fkAligned =
    roleJoin && roleId && sameUuid(roleJoin.id, roleId) && fkTruth === profileRoleColumn;

  let permissionNames = [];

  if (profileRoleColumn === 'super_admin') {
    permissionNames = [...KNOWN_PERMISSIONS];
  } else if (profileRoleColumn === 'admin' && fkAligned && fkTruth === 'admin') {
    permissionNames = extractPermissionsFromEmbed(roleJoin);
  } else {
    permissionNames = [...TRAINEE_DEFAULT_PERMISSIONS];
  }

  permissionNames = permissionNames.filter((p) => KNOWN_PERMISSIONS.includes(p));

  const roleRowForClient =
    profileRoleColumn === 'trainee' ? null : fkAligned ? roleJoin : null;

  return {
    ...rest,
    role: profileRoleColumn,
    role_row: roleRowForClient,
    permissionNames,
  };
}

/** Role tier from enriched profile — mirrors Supabase `profiles.role` (see enrichProfileRow). */
export function getAuthorityRole(profile) {
  if (!profile) return 'trainee';
  return normalizeRole(profile.role ?? 'trainee');
}

export function hasRole(user, roleName) {
  return getAuthorityRole(user) === normalizeRole(roleName);
}

export function hasPermission(user, permission) {
  if (!user) return false;
  if (hasRole(user, 'super_admin')) return true;
  if (!Array.isArray(user.permissionNames)) return false;
  return user.permissionNames.includes(permission);
}

export function isStaffAdmin(user) {
  return canAccessAdmin(getAuthorityRole(user));
}

/**
 * ADMIN console access — staff tier plus capability (super_admin bypasses permission matrix).
 */
export function canAccessAdminConsole(user) {
  if (!user) return false;
  const role = getAuthorityRole(user);
  if (!canAccessAdmin(role)) return false;
  if (isSuperAdmin(role)) return true;
  return hasPermission(user, 'view_admin_dashboard');
}

export async function getCurrentUserProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  return loadEnrichedProfile(user.id);
}

export function requireSuperAdmin(profile) {
  if (!profile || !hasRole(profile, 'super_admin')) {
    throw new Error('Super administrator privileges are required.');
  }
}

export function requireAdmin(profile) {
  if (!canAccessAdminConsole(profile)) {
    throw new Error('Administrator privileges are required.');
  }
}

export function requirePermission(profile, permission) {
  if (!profile || !hasPermission(profile, permission)) {
    throw new Error(`Permission denied: ${permission}`);
  }
}
