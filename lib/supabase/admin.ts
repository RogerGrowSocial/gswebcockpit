import 'server-only'
import { createClient } from '@supabase/supabase-js'

// Service-role client. Only for trusted server code that validates its own input
// (public form intake, migration scripts). Never pass user-controlled filters through it.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
}
