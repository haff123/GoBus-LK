import { createClient } from '@supabase/supabase-js';

let cachedClient = null;

export function getTransitMode(env = import.meta.env) {
  const raw = (env?.VITE_TRANSIT_MODE || 'local').toLowerCase().trim();
  return raw === 'cloud' ? 'cloud' : 'local';
}

export function getSupabaseConfig(env = import.meta.env) {
  const url = (env?.VITE_SUPABASE_URL || '').trim();
  const publishableKey = (env?.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

  const isValidUrl = /^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(url);
  const isConfigured = isValidUrl && publishableKey.length >= 20;

  return {
    url,
    publishableKey,
    isConfigured,
  };
}

/**
 * Returns the singleton Supabase client when valid public configuration exists,
 * or null in local mode / when configuration is missing.
 */
export function getSupabaseClient() {
  if (cachedClient) return cachedClient;

  const { url, publishableKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return null;
  }

  cachedClient = createClient(url, publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return cachedClient;
}

