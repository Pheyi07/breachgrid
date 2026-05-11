import { supabase } from './supabaseClient';
import { loadEnrichedProfile } from '../utils/rbac';

export const authService = {
  /**
   * Register a new Cyber Trainee
   */
  async signUp(email, password, fullName) {
    const { data: traineeRole, error: traineeRoleErr } = await supabase.from('roles').select('id').eq('name', 'trainee').maybeSingle();

    if (traineeRoleErr || !traineeRole?.id) {
      const msg =
        traineeRoleErr?.message ||
        'roles.trainee UUID missing — apply supabase/migrations roles script before signup.';
      throw new Error(msg);
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) throw error;

    if (data.user) {
      const { error: profileError } = await supabase.from('profiles').insert([
        {
          id: data.user.id,
          full_name: fullName,
          email,
          role: 'trainee',
          role_id: traineeRole.id,
        },
      ]);

      if (profileError) {
        console.error('Profile creation failed:', profileError);
        throw new Error('Account signup succeeded but profile bootstrap failed — verify roles table + RLS migrations are applied.');
      }
    }

    return data;
  },

  /**
   * Log in an existing Trainee
   */
  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  },

  /**
   * Request password reset email through Supabase Auth
   */
  async resetPasswordForEmail(email) {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
    return data;
  },

  /**
   * Sign out of the Grid
   */
  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  /**
   * Get current session profile
   */
  async getCurrentProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    return loadEnrichedProfile(user.id);
  }
};
