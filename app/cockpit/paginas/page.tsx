import Link from 'next/link'
import { requirePermission } from '@/lib/cockpit'
import { PageHeader, StatusBadge, fieldClass, buttonClass, formatDate } from '@/components/cockpit/ui'

export const dynamic = 'force-dynamic'
const PER_PAGE = 50

type SP = Promise<{ q?: string; type?: string; p?: string }>

export default async function PagesList({ searchParams }: { searchParams: SP }) {
  const { q = '', type = '', p = '1' } = await searchParams
  const { supabase, website } = await requirePermission('content.view')
  const pageNum = Math.max(1, Number.parseInt(p, 10) || 1)

  let query = supabase
    .from('pages')
    .select('id, path, title, page_type, status, updated_at', { count: 'exact' })
    .eq('website_id', website.id)
    .is('deleted_at', null)
    .order('path')
    .range((pageNum - 1) * PER_PAGE, pageNum * PER_PAGE - 1)
  const term = q.trim().slice(0, 100).replace(/[%_,()]/g, ' ')
  if (term) query = query.or(`title.ilike.%${term}%,path.ilike.%${term}%`)
  if (type) query = query.eq('page_type', type)
  const { data, count } = await query
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / PER_PAGE))
  const link = (n: number) => `/cockpit/paginas?${new URLSearchParams({ q, type, p: String(n) })}`

  return (
    <>
      <PageHeader title="Pagina's" description={`${total} pagina's gevonden`} />
      <form className="mb-4 flex flex-col gap-3 sm:flex-row" role="search">
        <label htmlFor="q" className="sr-only">Zoeken</label>
        <input id="q" name="q" defaultValue={q} placeholder="Zoek op titel of pad" className={fieldClass} />
        <label htmlFor="type" className="sr-only">Type</label>
        <select id="type" name="type" defaultValue={type} className={`${fieldClass} sm:w-48`}>
          <option value="">Alle types</option>
          {['home', 'page', 'solution', 'feature', 'integration', 'reference', 'partner', 'news', 'video', 'knowledge', 'portfolio'].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <button type="submit" className={buttonClass}>Filter</button>
      </form>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-border bg-muted/60 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Titel</th>
              <th scope="col" className="px-4 py-3 font-medium">Type</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Bijgewerkt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((page) => (
              <tr key={page.id} className="hover:bg-muted/40">
                <td className="px-4 py-3">
                  <Link href={`/cockpit/paginas/${page.id}`} className="font-medium text-foreground hover:text-primary">
                    {page.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{page.path}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{page.page_type}</td>
                <td className="px-4 py-3"><StatusBadge status={page.status} /></td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(page.updated_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="Paginering" className="mt-4 flex items-center justify-between text-sm">
          {pageNum > 1 ? <Link href={link(pageNum - 1)} className="text-primary">Vorige</Link> : <span />}
          <span className="text-muted-foreground">Pagina {pageNum} van {pages}</span>
          {pageNum < pages ? <Link href={link(pageNum + 1)} className="text-primary">Volgende</Link> : <span />}
        </nav>
      )}
    </>
  )
}
