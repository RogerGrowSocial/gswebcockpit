import 'server-only'
import { cache } from 'react'
import { createAdminClient } from '@/lib/supabase/admin'

export const SITE_SLUG = 'probouws'

export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'image'; src: string; alt: string }

export type Section = {
  id: string
  section_type: string
  position: number
  content: { heading: string | null; level?: number; blocks?: Block[]; [key: string]: unknown }
}

export type SeoRow = {
  meta_title: string | null
  meta_description: string | null
  canonical_url: string | null
  robots: string
  og_image_path: string | null
  structured_data: unknown[]
}

export const ARCHIVES: Record<string, { title: string; pageType: string; intro: string }> = {
  '/oplossingen': { title: 'Oplossingen', pageType: 'solution', intro: 'Software voor elke tak van bouw en techniek.' },
  '/functie': { title: 'Functies', pageType: 'feature', intro: 'Alle functies van Robaws op een rij.' },
  '/referenties': { title: 'Referenties', pageType: 'reference', intro: 'Bedrijven die dagelijks met Robaws werken.' },
  '/partners': { title: 'Partners', pageType: 'partner', intro: 'Onze partners en koppelingen.' },
  '/integratie': { title: 'Integraties', pageType: 'integration', intro: 'Koppel Robaws aan je bestaande software.' },
  '/nieuws': { title: 'Nieuws', pageType: 'news', intro: 'Het laatste nieuws van Probouws.' },
  '/videos': { title: "Video's", pageType: 'video', intro: 'Bekijk Robaws in actie.' },
  '/kennisbank': { title: 'Kennisbank', pageType: 'knowledge', intro: 'Handige artikelen en uitleg.' },
  '/portfolio-item': { title: 'Portfolio', pageType: 'portfolio', intro: 'Projecten en cases.' },
}

export const getWebsite = cache(async () => {
  const db = createAdminClient()
  const { data } = await db
    .from('websites')
    .select('id, name, status')
    .eq('slug', SITE_SLUG)
    .is('deleted_at', null)
    .single()
  return data
})

export function normalizePath(segments: string[] | undefined) {
  if (!segments?.length) return '/'
  return `/${segments.map((s) => decodeURIComponent(s).toLowerCase()).join('/')}`
}

export const getPublishedPage = cache(async (path: string) => {
  const site = await getWebsite()
  if (!site) return null
  const db = createAdminClient()
  const { data: page } = await db
    .from('pages')
    .select('id, path, title, page_type, template, published_at, updated_at')
    .eq('website_id', site.id)
    .eq('path', path)
    .eq('status', 'published')
    .is('deleted_at', null)
    .maybeSingle()
  if (!page) return null

  const [{ data: sections }, { data: seo }] = await Promise.all([
    db
      .from('page_sections')
      .select('id, section_type, position, content')
      .eq('page_id', page.id)
      .eq('is_visible', true)
      .order('position'),
    db
      .from('seo_settings')
      .select('meta_title, meta_description, canonical_url, robots, og_image_path, structured_data')
      .eq('page_id', page.id)
      .maybeSingle(),
  ])

  return { page, sections: (sections ?? []) as Section[], seo: seo as SeoRow | null }
})

export async function getArchive(pageType: string) {
  const site = await getWebsite()
  if (!site) return []
  const db = createAdminClient()
  const { data } = await db
    .from('pages')
    .select('id, path, title, page_type, published_at')
    .eq('website_id', site.id)
    .eq('page_type', pageType)
    .eq('status', 'published')
    .is('deleted_at', null)
    .order('title')
    .limit(500)
  return data ?? []
}

export type NewsItem = {
  id: string
  path: string
  title: string
  published_at: string | null
  image: string | null
  excerpt: string | null
}

export const getNewsItems = cache(async (limit = 200): Promise<NewsItem[]> => {
  const site = await getWebsite()
  if (!site) return []
  const db = createAdminClient()
  const { data } = await db
    .from('pages')
    .select('id, path, title, published_at, seo_settings(og_image_path, meta_description)')
    .eq('website_id', site.id)
    .eq('page_type', 'news')
    .eq('status', 'published')
    .is('deleted_at', null)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit)
  return (data ?? []).map((row) => {
    const seo = (Array.isArray(row.seo_settings) ? row.seo_settings[0] : row.seo_settings) as
      | { og_image_path: string | null; meta_description: string | null }
      | null
    return {
      id: row.id,
      path: row.path,
      title: row.title,
      published_at: row.published_at,
      image: seo?.og_image_path ?? null,
      excerpt: seo?.meta_description ?? null,
    }
  })
})

export async function findRedirect(path: string) {
  const site = await getWebsite()
  if (!site) return null
  const db = createAdminClient()
  const { data } = await db
    .from('redirects')
    .select('destination, status_code')
    .eq('website_id', site.id)
    .eq('source_path', path)
    .eq('is_active', true)
    .maybeSingle()
  return data
}

export function siteIsIndexable(status: string | undefined) {
  return status === 'live'
}
