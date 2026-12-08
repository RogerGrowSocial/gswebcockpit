'use server'

import { z } from 'zod'
import { COMPANY_SIZES } from '@/lib/form-options'
import { storeSubmission } from '@/lib/form-submit'

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160).optional().default(''),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).regex(/^[0-9+\-()\s]*$/).optional().default(''),
  company_size: z.preprocess((v) => (v === '' ? undefined : v), z.enum(COMPANY_SIZES).optional()),
  current_software: z.string().trim().max(160).optional().default(''),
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

  const { website: _hp, consent: _c, page_path, ...data } = parsed.data
  const result = await storeSubmission('contact', data, page_path)
  if (!result.ok) return { error: result.error }
  return { ok: true, message: result.form.success_message ?? 'Bedankt voor je bericht.' }
}
