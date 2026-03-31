import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './info';

// Singleton instance to avoid multiple GoTrueClient instances
let supabaseInstance: SupabaseClient | null = null;

// Create and export a singleton Supabase client
export const createClient = (): SupabaseClient => {
  if (!supabaseInstance) {
    supabaseInstance = createSupabaseClient(
      `https://${projectId}.supabase.co`,
      publicAnonKey
    );
  }
  return supabaseInstance;
};

// Create the singleton instance
export const supabase = createClient();

// Default export for compatibility
export default supabase;