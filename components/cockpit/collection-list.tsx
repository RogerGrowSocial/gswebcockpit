import Link from 'next/link'
import { ImageOff } from 'lucide-react'
import { can, requirePermission } from '@/lib/cockpit'
import { PageHeader, StatusBadge, buttonClass, fieldClass, formatDate } from '@/components/cockpit/ui'
import { NewCollectionItem } from '@/components/cockpit/new-collection-item'
import type { CollectionKind } from '@/app/cockpit/actions'

const CONFIG: Record<CollectionKind, { title: string; pageType: string; archivePath: string; route: string; noun: string }> = {
  news: { title: 'Nieuws', pageType: 'news', archivePath: '/nieuws', route: '/cockpit/nieuws', noun: 'bericht' },
  reference: { title: 'Referenties', pageType: 'reference', archivePath: '/referenties', route: '/cockpit/referenties', noun: 'referentie' },
}

export async function CollectionList({ kind, q }: { kind: CollectionKind; q: string }) {
  const cfg = CONFIG[kind]
  const { supabase, website } = await requirePermission('content.view')
  let query = supabase
    .from('pages')
    .select('id, path, title, status, published_at, updated_at, seo_settings(og_image_path)')
    .eq('website_id', website.id)
    .eq('page_type', cfg.pageType)
    .neq('path', cfg.archivePath)
    .is('deleted_at', null)
    .order('published_at', { ascending: false, nullsFirst: true })
    .limit(300)
  const term = q.trim().slice(0, 100).replace(/[%_,()]/g, ' ')
  if (term) query = query.ilike('title', `%${term}%`)
  const [{ data }, canEdit] = await Promise.all([query, can('content.edit')])

  return (
    <>
      <PageHeader title={cfg.title} description={`${data?.length ?? 0} items`}>
        {canEdit && <NewCollectionItem kind={kind} noun={cfg.noun} />}
      </PageHeader>
      <form className="mb-4 flex flex-col gap-3 sm:flex-row" role="search">
        <label htmlFor="q" className="sr-only">Zoeken</label>
        <input id="q" name="q" defaultValue={q} placeholder="Zoek op titel" className={fieldClass} />
        <button type="submit" className={buttonClass}>Zoek</button>
      </form>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {data?.map((item) => {
          const seo = (Array.isArray(item.seo_settings) ? item.seo_settings[0] : item.seo_settings) as { og_image_path: string | null } | null
          return (
            <li key={item.id}>
              <Link href={`/cockpit/paginas/${item.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/40">
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                  {seo?.og_image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={seo.og_image_path} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <ImageOff className="size-5 text-muted-foreground" aria-hidden />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-medium text-foreground">{item.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{item.path}</span>
                </div>
                <div className="hidden flex-col items-end gap-1 sm:flex">
                  <StatusBadge status={item.status} />
                  <span className="text-xs text-muted-foreground">{formatDate(item.published_at ?? item.updated_at)}</span>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
