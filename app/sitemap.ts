import type { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWebsite } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getWebsite()
  if (!site) return []
  const db = createAdminClient()
  const [{ data: pages }, { data: noindex }] = await Promise.all([
    db
      .from('pages')
      .select('id, path, updated_at')
      .eq('website_id', site.id)
      .eq('status', 'published')
      .is('deleted_at', null)
      .limit(5000),
    db.from('seo_settings').select('page_id').eq('website_id', site.id).ilike('robots', '%noindex%'),
  ])
  const excluded = new Set((noindex ?? []).map((r) => r.page_id))

  return (pages ?? [])
    .filter((p) => !excluded.has(p.id))
    .map((p) => ({ url: `https://www.probouws.nl${p.path === '/' ? '' : p.path}`, lastModified: p.updated_at }))
}
