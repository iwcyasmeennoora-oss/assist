import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

function isConfiguredHttpUrl(value: string): boolean {
  if (!value || value.startsWith('YOUR_')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isConfiguredKey(value: string): boolean {
  return Boolean(value) && !value.startsWith('YOUR_');
}

export const isSupabaseConfigured =
  isConfiguredHttpUrl(rawUrl) && isConfiguredKey(rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey)
  : null;
