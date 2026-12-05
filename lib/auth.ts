import { createClient } from "@/lib/supabase/server"

/*
 * Admins sign in with their Supabase account (see app/login). The proxy
 * only guards pages, so every server action and admin route handler
 * calls this first.
 */
export async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    throw new Error("Your session has expired. Sign in again.")
  }
}
