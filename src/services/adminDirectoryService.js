import { supabase } from './supabaseClient';

export async function fetchMatrixData() {
  const [rolesRes, permissionsRes] = await Promise.all([
    supabase.from('roles').select('*').order('name'),
    supabase.from('permissions').select('*').order('name'),
  ]);
  if (rolesRes.error) throw rolesRes.error;
  if (permissionsRes.error) throw permissionsRes.error;

  const { data: links, error: linkErr } = await supabase.from('role_permissions').select('*');
  if (linkErr) throw linkErr;

  return {
    roles: rolesRes.data || [],
    permissions: permissionsRes.data || [],
    rolePermissions: links || [],
  };
}

export async function fetchUserDirectory() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, role_id')
    .order('created_at');
  if (error) throw error;
  return data || [];
}

export async function fetchRolesList() {
  const { data, error } = await supabase.from('roles').select('id, name').order('name');
  if (error) throw error;
  return data || [];
}
