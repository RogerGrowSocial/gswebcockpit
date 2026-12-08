'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { ACTIVE_SITE_COOKIE, getCockpit, requireSuperAdmin } from '@/lib/cockpit'
import type { ActionState } from '@/app/cockpit/actions'

const SAFE_NEXT = new Set(['/cockpit/website', '/cockpit/paginas', '/cockpit/nieuws', '/cockpit/referenties', '/cockpit/media', '/cockpit/inzendingen', '/cockpit/redirects', '/cockpit/migratie'])

export async function switchWebsite(formData: FormData) {
  const slug = z.string().min(1).max(80).safeParse(formData.get('slug'))
  const { websites } = await getCockpit()
  const target = slug.success ? websites.find((w) => w.slug === slug.data) : undefined
  if (!target) redirect('/cockpit?error=forbidden')

  ;(await cookies()).set(ACTIVE_SITE_COOKIE, target.slug, {
    httpOnly: true,
    sameSite: 'lax',
    secure: true,
    path: '/cockpit',
    maxAge: 60 * 60 * 24 * 365,
  })

  const next = String(formData.get('next') ?? '')
  // Detail routes like /cockpit/paginas/<id> belong to the previous site, so fall back to the list.
  const base = next.split('/').slice(0, 3).join('/')
  redirect(SAFE_NEXT.has(base) ? base : '/cockpit/website')
}

const slugify = (v: string) =>
  v.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

const websiteSchema = z.object({
  name: z.string().trim().min(2, 'Geef de website een naam.').max(80),
  slug: z.string().trim().max(60).optional(),
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .max(253)
    .regex(/^([a-z0-9-]+\.)+[a-z]{2,}$/, 'Vul een geldig domein in, bijvoorbeeld klant.nl.')
    .optional()
    .or(z.literal('')),
  organizationId: z.string().uuid().optional().or(z.literal('')),
  organizationName: z.string().trim().max(80).optional(),
  status: z.enum(['development', 'staging', 'live', 'paused']),
})

export async function createWebsite(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireSuperAdmin()
  const parsed = websiteSchema.safeParse({
    name: formData.get('name'),
    slug: formData.get('slug') || undefined,
    domain: formData.get('domain') || '',
    organizationId: formData.get('organizationId') || '',
    organizationName: formData.get('organizationName') || undefined,
    status: formData.get('status') || 'development',
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Controleer de velden.' }
  const input = parsed.data

  const slug = slugify(input.slug || input.name)
  if (slug.length < 2) return { error: 'Kies een slug met minimaal twee tekens.' }

  let organizationId = input.organizationId || ''
  if (!organizationId) {
    const orgName = input.organizationName || input.name
    const { data: org, error } = await supabase
      .from('organizations')
      .insert({ name: orgName, slug: slugify(orgName), kind: 'client' })
      .select('id')
      .single()
    if (error || !org) {
      return { error: error?.code === '23505' ? 'Er bestaat al een klant met die naam. Kies hem uit de lijst.' : 'Klant kon niet worden aangemaakt.' }
    }
    organizationId = org.id
  }

  const { data: website, error } = await supabase
    .from('websites')
    .insert({ organization_id: organizationId, name: input.name, slug, studio_name: `${input.name} Studio`, status: input.status })
    .select('id, slug')
    .single()
  if (error || !website) {
    return { error: error?.code === '23505' ? 'Die slug is al in gebruik.' : 'Website kon niet worden aangemaakt.' }
  }

  const results = await Promise.all([
    supabase.from('website_settings').insert({ website_id: website.id }),
    supabase.from('branding_settings').insert({ website_id: website.id }),
    input.domain
      ? supabase.from('website_domains').insert({ website_id: website.id, domain: input.domain, is_primary: true, environment: 'production' })
      : Promise.resolve({ error: null }),
  ])
  const failed = results.find((r) => r.error)
  if (failed?.error) {
    return { error: failed.error.code === '23505' ? 'Dat domein is al gekoppeld aan een andere website.' : 'Website is aangemaakt, maar instellingen konden niet worden opgeslagen.' }
  }

  ;(await cookies()).set(ACTIVE_SITE_COOKIE, website.slug, { httpOnly: true, sameSite: 'lax', secure: true, path: '/cockpit', maxAge: 60 * 60 * 24 * 365 })
  revalidatePath('/cockpit', 'layout')
  redirect('/cockpit/website')
}
