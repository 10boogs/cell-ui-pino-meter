import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

let client: SupabaseClient<Database> | undefined

export function getSupabaseClient() {
  if (client) {
    return client
  }

  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = import.meta.env

  if (!VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env.local and add your project URL and publishable key.',
    )
  }

  client = createClient<Database>(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
  return client
}
