'use server'

import { z } from 'zod'
import { BROCHURE_SECTORS } from '@/lib/form-options'
import { storeSubmission } from '@/lib/form-submit'

const schema = z.object({
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(160).optional().default(''),
  phone: z.string().trim().max(40).regex(/^[0-9+\-()\s]*$/).optional().default(''),
  sector: z.enum(BROCHURE_SECTORS.map((s) => s.value) as [string, ...string[]]),
  newsletter_opt_in: z.literal('on').optional(),
  callback_requested: z.literal('on').optional(),
  placement: z.enum(['header', 'footer', 'content']).optional(),
  page_path: z.string().max(300).startsWith('/').optional(),
  website: z.string().max(0).optional(),
})

export type BrochureState = { ok?: boolean; error?: string; message?: string; downloadUrl?: string }

export async function requestBrochure(_prev: BrochureState, formData: FormData): Promise<BrochureState> {
  const raw = Object.fromEntries(formData)
  if (typeof raw.website === 'string' && raw.website.length > 0) {
    return { ok: true, message: 'Bedankt voor je aanvraag.' }
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0]
    if (field === 'email') return { error: 'Vul een geldig e-mailadres in.' }
    if (field === 'sector') return { error: 'Kies welke brochure je wilt ontvangen.' }
    return { error: 'Controleer de ingevulde velden.' }
  }

  const { website: _hp, page_path, newsletter_opt_in, callback_requested, ...rest } = parsed.data
  const data = { ...rest, newsletter_opt_in: Boolean(newsletter_opt_in), callback_requested: Boolean(callback_requested) }
  const result = await storeSubmission('brochure', data, page_path)
  if (!result.ok) return { error: result.error }

  const downloads = (result.form.settings.downloads ?? {}) as Record<string, unknown>
  const url = downloads[rest.sector]
  const downloadUrl = typeof url === 'string' && /^https:\/\//.test(url) ? url : undefined

  return {
    ok: true,
    downloadUrl,
    message: downloadUrl
      ? 'Bedankt. Je brochure staat klaar.'
      : (result.form.success_message ?? 'Bedankt voor je aanvraag.'),
  }
}
