'use server'

import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWebsite } from '@/lib/site'

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160).optional().default(''),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).regex(/^[0-9+\-()\s]*$/).optional().default(''),
  message: z.string().trim().max(4000).optional().default(''),
  consent: z.literal('on'),
  page_path: z.string().max(300).startsWith('/').optional(),
  website: z.string().max(0).optional(),
})

export type ContactState = { ok?: boolean; error?: string; message?: string }

export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(formData)
  if (typeof raw.website === 'string' && raw.website.length > 0) {
    return { ok: true, message: 'Bedankt voor je bericht.' }
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0]
    if (field === 'consent') return { error: 'Geef toestemming om je gegevens te verwerken.' }
    if (field === 'email') return { error: 'Vul een geldig e-mailadres in.' }
    if (field === 'name') return { error: 'Vul je naam in.' }
    return { error: 'Controleer de ingevulde velden.' }
  }

  const site = await getWebsite()
  if (!site) return { error: 'Het formulier is tijdelijk niet beschikbaar.' }

  const db = createAdminClient()
  const { data: form } = await db
    .from('forms')
    .select('id, success_message, spam_protection')
    .eq('website_id', site.id)
    .eq('key', 'contact')
    .eq('is_active', true)
    .is('deleted_at', null)
    .single()
  if (!form) return { error: 'Het formulier is tijdelijk niet beschikbaar.' }

  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const ipHash = createHash('sha256').update(`${site.id}:${ip}`).digest('hex')

  const limit = Number((form.spam_protection as { rate_limit_per_hour?: number })?.rate_limit_per_hour ?? 10)
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count } = await db
    .from('form_submissions')
    .select('id', { count: 'exact', head: true })
    .eq('form_id', form.id)
    .eq('ip_hash', ipHash)
    .gte('created_at', since)
  if ((count ?? 0) >= limit) return { error: 'Te veel inzendingen. Probeer het later opnieuw.' }

  const { website: _hp, consent: _c, page_path, ...data } = parsed.data
  const { error } = await db.from('form_submissions').insert({
    website_id: site.id,
    form_id: form.id,
    data,
    page_path: page_path ?? null,
    referrer: h.get('referer')?.slice(0, 500) ?? null,
    consent_given: true,
    ip_hash: ipHash,
    user_agent: h.get('user-agent')?.slice(0, 300) ?? null,
  })
  if (error) {
    console.error('[contact] insert failed', error.code)
    return { error: 'Versturen is mislukt. Probeer het later opnieuw.' }
  }

  return { ok: true, message: form.success_message ?? 'Bedankt voor je bericht.' }
}
