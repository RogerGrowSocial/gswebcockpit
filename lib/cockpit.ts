import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { SITE_SLUG } from '@/lib/site'

export const getCockpit = cache(async () => {
  const ctx = await requireUser()
  const { data: website } = await ctx.supabase
    .from('websites')
    .select('id, name, slug, status')
    .eq('slug', SITE_SLUG)
    .is('deleted_at', null)
    .maybeSingle()
  return { ...ctx, website }
})

export async function requirePermission(permission: string) {
  const ctx = await getCockpit()
  if (!ctx.website) redirect('/cockpit')
  const { data: allowed } = await ctx.supabase.rpc('has_website_permission', {
    p_website_id: ctx.website.id,
    p_permission: permission,
  })
  if (!allowed) redirect('/cockpit?error=forbidden')
  return { ...ctx, website: ctx.website }
}

export async function can(permission: string) {
  const ctx = await getCockpit()
  if (!ctx.website) return false
  const { data } = await ctx.supabase.rpc('has_website_permission', {
    p_website_id: ctx.website.id,
    p_permission: permission,
  })
  return Boolean(data)
}
