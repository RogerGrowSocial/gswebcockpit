import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'

export const ACTIVE_SITE_COOKIE = 'gs_active_site'

export type CockpitWebsite = {
  id: string
  name: string
  slug: string
  status: string
  environment: string
  organization: { id: string; name: string; kind: string } | null
  domains: { domain: string; is_primary: boolean }[]
}

export const getCockpit = cache(async () => {
  const ctx = await requireUser()
  const { data } = await ctx.supabase
    .from('websites')
    .select('id, name, slug, status, environment, organization:organizations(id, name, kind), domains:website_domains(domain, is_primary)')
    .is('deleted_at', null)
    .order('name')

  const websites = (data ?? []) as unknown as CockpitWebsite[]
  const preferred = (await cookies()).get(ACTIVE_SITE_COOKIE)?.value
  const website = websites.find((w) => w.slug === preferred) ?? websites[0] ?? null
  const isSuperAdmin = Boolean(ctx.profile?.is_super_admin)

  return { ...ctx, websites, website, isSuperAdmin }
})

export async function requirePermission(permission: string) {
  const ctx = await getCockpit()
  if (!ctx.website) redirect('/cockpit')
  const { data: allowed } = await ctx.supabase.rpc('has_website_permission', {
    p_website_id: ctx.website.id,
    p_permission: permission,
  })
  if (!allowed) redirect('/cockpit/website?error=forbidden')
  return { ...ctx, website: ctx.website }
}

export async function requireSuperAdmin() {
  const ctx = await getCockpit()
  if (!ctx.isSuperAdmin) redirect('/cockpit?error=forbidden')
  return ctx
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

export function primaryDomain(w: CockpitWebsite) {
  return (w.domains.find((d) => d.is_primary) ?? w.domains[0])?.domain ?? null
}
