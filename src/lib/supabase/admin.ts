import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/**
 * Service Role client — שרת בלבד!
 * משמש לסוכני AI ולפעולות מנהל.
 * לעולם לא לחשוף ל-client.
 */
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}
