import 'server-only'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export function safeNextPath(next: string | null | undefined) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return '/cockpit'
  return next
}

export async function requireUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, is_super_admin')
    .eq('id', user.id)
    .single()

  return { supabase, user, profile }
}

export async function requireWebsitePermission(websiteId: string, permission: string) {
  const ctx = await requireUser()
  const { data: allowed } = await ctx.supabase.rpc('has_website_permission', {
    p_website_id: websiteId,
    p_permission: permission,
  })
  if (!allowed) redirect('/cockpit?error=forbidden')
  return ctx
}
