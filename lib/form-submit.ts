import 'server-only'
import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWebsite } from '@/lib/site'

type StoredForm = { id: string; success_message: string | null; settings: Record<string, unknown> }

export type StoreResult = { ok: true; form: StoredForm } | { ok: false; error: string }

export async function storeSubmission(
  formKey: string,
  data: Record<string, unknown>,
  pagePath: string | undefined,
): Promise<StoreResult> {
  const site = await getWebsite()
  if (!site) return { ok: false, error: 'Het formulier is tijdelijk niet beschikbaar.' }

  const db = createAdminClient()
  const { data: form } = await db
    .from('forms')
    .select('id, success_message, spam_protection, settings')
    .eq('website_id', site.id)
    .eq('key', formKey)
    .eq('is_active', true)
    .is('deleted_at', null)
    .single()
  if (!form) return { ok: false, error: 'Het formulier is tijdelijk niet beschikbaar.' }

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
  if ((count ?? 0) >= limit) return { ok: false, error: 'Te veel inzendingen. Probeer het later opnieuw.' }

  const { error } = await db.from('form_submissions').insert({
    website_id: site.id,
    form_id: form.id,
    data,
    page_path: pagePath ?? null,
    referrer: h.get('referer')?.slice(0, 500) ?? null,
    consent_given: true,
    ip_hash: ipHash,
    user_agent: h.get('user-agent')?.slice(0, 300) ?? null,
  })
  if (error) {
    console.error(`[${formKey}] insert failed`, error.code)
    return { ok: false, error: 'Versturen is mislukt. Probeer het later opnieuw.' }
  }

  return {
    ok: true,
    form: { id: form.id, success_message: form.success_message, settings: (form.settings ?? {}) as Record<string, unknown> },
  }
}
