import { createClient } from '@supabase/supabase-js'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'

if (SUPABASE_PUBLISHABLE_KEY.startsWith('sb_secret_')) {
  throw new Error('config.ts holds a SECRET key. Use the publishable key instead.')
}

/** null until the project is configured. */
export const supabase = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null
