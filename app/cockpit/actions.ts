'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requirePermission } from '@/lib/cockpit'
import type { Block } from '@/lib/site'

export type ActionState = { ok?: boolean; error?: string }

const uuid = z.string().uuid()
const PAGE_STATUSES = ['draft', 'in_review', 'published', 'archived'] as const

function rebuildBlocks(original: Block[], formData: FormData, sectionId: string): Block[] {
  return original.map((block, i) => {
    const value = formData.get(`s.${sectionId}.b.${i}`)
    if (typeof value !== 'string') return block
    const text = value.slice(0, 10000)
    if (block.type === 'list') return { ...block, items: text.split('\n').map((l) => l.trim()).filter(Boolean) }
    if (block.type === 'image') return { ...block, alt: text.slice(0, 300) }
    return { ...block, text }
  })
}

export async function savePage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const pageId = uuid.safeParse(formData.get('page_id'))
  if (!pageId.success) return { error: 'Ongeldige pagina.' }
  const { supabase, website } = await requirePermission('content.edit')

  const { data: page } = await supabase
    .from('pages')
    .select('id, path, status')
    .eq('id', pageId.data)
    .eq('website_id', website.id)
    .is('deleted_at', null)
    .single()
  if (!page) return { error: 'Pagina niet gevonden.' }

  const title = String(formData.get('title') ?? '').trim().slice(0, 300)
  if (!title) return { error: 'Titel is verplicht.' }
  const status = String(formData.get('status') ?? page.status)
  if (!PAGE_STATUSES.includes(status as (typeof PAGE_STATUSES)[number])) return { error: 'Ongeldige status.' }

  if (status !== page.status && (status === 'published' || page.status === 'published')) {
    const { data: mayPublish } = await supabase.rpc('has_website_permission', {
      p_website_id: website.id,
      p_permission: 'content.publish',
    })
    if (!mayPublish) return { error: 'Je hebt geen rechten om te publiceren.' }
  }

  const { error: pageError } = await supabase
    .from('pages')
    .update({ title, status, ...(status === 'published' && page.status !== 'published' ? { published_at: new Date().toISOString() } : {}) })
    .eq('id', page.id)
    .eq('website_id', website.id)
  if (pageError) return { error: 'Opslaan van de pagina is mislukt.' }

  const { data: sections } = await supabase
    .from('page_sections')
    .select('id, content')
    .eq('page_id', page.id)
    .eq('website_id', website.id)
  for (const section of sections ?? []) {
    const content = section.content as { heading: string | null; blocks: Block[] }
    const heading = formData.get(`s.${section.id}.heading`)
    const next = {
      ...content,
      heading: typeof heading === 'string' ? heading.slice(0, 500) || null : content.heading,
      blocks: rebuildBlocks(content.blocks ?? [], formData, section.id),
    }
    const { error } = await supabase.from('page_sections').update({ content: next }).eq('id', section.id).eq('website_id', website.id)
    if (error) return { error: 'Opslaan van een sectie is mislukt.' }
  }

  const { data: maySeo } = await supabase.rpc('has_website_permission', { p_website_id: website.id, p_permission: 'seo.manage' })
  if (maySeo) {
    const robots = String(formData.get('robots') ?? 'index,follow')
    const cover = String(formData.get('og_image_path') ?? '').trim().slice(0, 1000)
    if (cover && !/^https:\/\/[^\s"'<>]+$/.test(cover)) return { error: 'De omslagafbeelding moet een https-link zijn.' }
    const seo = {
      og_image_path: cover || null,
      meta_title: String(formData.get('meta_title') ?? '').trim().slice(0, 200) || null,
      meta_description: String(formData.get('meta_description') ?? '').trim().slice(0, 400) || null,
      robots: ['index,follow', 'noindex,follow', 'noindex,nofollow'].includes(robots) ? robots : 'index,follow',
    }
    const { data: existing } = await supabase.from('seo_settings').select('id').eq('page_id', page.id).eq('website_id', website.id).maybeSingle()
    const { error } = existing
      ? await supabase.from('seo_settings').update(seo).eq('id', existing.id)
      : await supabase.from('seo_settings').insert({ ...seo, website_id: website.id, page_id: page.id })
    if (error) return { error: 'Opslaan van SEO is mislukt.' }
  }

  revalidatePath(page.path)
  revalidatePath('/cockpit/paginas')
  return { ok: true }
}

export type CollectionKind = 'news' | 'reference'

const COLLECTIONS: Record<CollectionKind, { prefix: string; pageType: string; intro: string }> = {
  news: { prefix: '/nieuws', pageType: 'news', intro: 'Schrijf hier een korte inleiding van het bericht.' },
  reference: { prefix: '/referenties', pageType: 'reference', intro: 'Vertel hier wie de klant is en hoe zij met Robaws werken.' },
}

function slugify(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export async function createCollectionItem(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const kind = String(formData.get('kind')) as CollectionKind
  const cfg = COLLECTIONS[kind]
  if (!cfg) return { error: 'Onbekend type.' }
  const title = String(formData.get('title') ?? '').trim().slice(0, 300)
  const slug = slugify(title)
  if (!slug) return { error: 'Geef een titel op.' }
  const { supabase, website, user } = await requirePermission('content.edit')

  const { data: taken } = await supabase
    .from('pages')
    .select('path')
    .eq('website_id', website.id)
    .like('path', `${cfg.prefix}/${slug}%`)
    .is('deleted_at', null)
  const used = new Set((taken ?? []).map((p) => p.path))
  let path = `${cfg.prefix}/${slug}`
  for (let n = 2; used.has(path); n++) path = `${cfg.prefix}/${slug}-${n}`

  const { data: page, error } = await supabase
    .from('pages')
    .insert({ website_id: website.id, path, title, page_type: cfg.pageType, status: 'draft', created_by: user.id, updated_by: user.id })
    .select('id')
    .single()
  if (error || !page) return { error: 'Aanmaken is mislukt.' }

  const prose = (heading: string | null, text: string, position: number) => ({
    website_id: website.id,
    page_id: page.id,
    section_type: 'prose',
    position,
    content: { v: 2, kind: 'prose', level: 2, heading, ctas: [], blocks: [{ type: 'paragraph', text }] },
  })
  const { error: sectionError } = await supabase
    .from('page_sections')
    .insert([prose(null, cfg.intro, 0), prose('Tussenkop', 'Schrijf hier de eerste alinea.', 1)])
  if (sectionError) return { error: 'De pagina is aangemaakt, maar de secties niet.' }

  revalidatePath(kind === 'news' ? '/cockpit/nieuws' : '/cockpit/referenties')
  redirect(`/cockpit/paginas/${page.id}`)
}

const SUB_STATUSES = ['new', 'in_progress', 'handled', 'spam', 'archived']

export async function updateSubmissionStatus(formData: FormData) {
  const id = uuid.safeParse(formData.get('id'))
  const status = String(formData.get('status'))
  if (!id.success || !SUB_STATUSES.includes(status)) return
  const { supabase, website } = await requirePermission('submissions.manage')
  await supabase
    .from('form_submissions')
    .update({ status })
    .eq('id', id.data)
    .eq('website_id', website.id)
  revalidatePath('/cockpit/inzendingen')
}

const redirectSchema = z.object({
  source_path: z.string().trim().min(1).max(500).startsWith('/'),
  destination: z
    .string()
    .trim()
    .min(1)
    .max(1000)
    .refine((v) => (v.startsWith('/') && !v.startsWith('//')) || /^https:\/\/[^\s]+$/.test(v), 'Ongeldige bestemming'),
  status_code: z.coerce.number().refine((n) => [301, 302, 307, 308, 410].includes(n)),
})

export async function createRedirect(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = redirectSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: 'Controleer het bronpad en de bestemming.' }
  const { supabase, website } = await requirePermission('redirects.manage')
  const source = parsed.data.source_path.toLowerCase().replace(/\/+$/, '') || '/'
  if (source === parsed.data.destination) return { error: 'Bron en bestemming mogen niet gelijk zijn.' }
  const { error } = await supabase.from('redirects').insert({ ...parsed.data, source_path: source, website_id: website.id, is_active: true })
  if (error) return { error: error.code === '23505' ? 'Er bestaat al een redirect voor dit pad.' : 'Opslaan is mislukt.' }
  revalidatePath('/cockpit/redirects')
  return { ok: true }
}

export async function toggleRedirect(formData: FormData) {
  const id = uuid.safeParse(formData.get('id'))
  if (!id.success) return
  const { supabase, website } = await requirePermission('redirects.manage')
  const active = formData.get('active') === 'true'
  await supabase.from('redirects').update({ is_active: !active }).eq('id', id.data).eq('website_id', website.id)
  revalidatePath('/cockpit/redirects')
}
