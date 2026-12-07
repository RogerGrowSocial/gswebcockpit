import Link from 'next/link'
import { requirePermission } from '@/lib/cockpit'
import { PageHeader, Panel, StatusBadge } from '@/components/cockpit/ui'

export const dynamic = 'force-dynamic'
const PER_PAGE = 100

export default async function Migration({ searchParams }: { searchParams: Promise<{ status?: string; p?: string }> }) {
  const { status = '', p = '1' } = await searchParams
  const { supabase, website } = await requirePermission('website.view')
  const pageNum = Math.max(1, Number.parseInt(p, 10) || 1)

  const { data: all } = await supabase
    .from('migration_records')
    .select('migration_status')
    .eq('website_id', website.id)
    .limit(5000)
  const totals = (all ?? []).reduce<Record<string, number>>((acc, r) => {
    acc[r.migration_status] = (acc[r.migration_status] ?? 0) + 1
    return acc
  }, {})

  let q = supabase
    .from('migration_records')
    .select('id, original_url, new_url, http_status, page_type, migration_status', { count: 'exact' })
    .eq('website_id', website.id)
    .order('original_url')
    .range((pageNum - 1) * PER_PAGE, pageNum * PER_PAGE - 1)
  if (status && totals[status] !== undefined) q = q.eq('migration_status', status)
  const { data, count } = await q
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE))
  const link = (n: number) => `/cockpit/migratie?${new URLSearchParams({ status, p: String(n) })}`

  return (
    <>
      <PageHeader title="Migratie" description={`${all?.length ?? 0} URLs van probouws.nl geïnventariseerd.`} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/cockpit/migratie" className={`rounded-full border px-3 py-1 ${!status ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'}`}>
          Alles
        </Link>
        {Object.entries(totals).map(([s, n]) => (
          <Link key={s} href={`/cockpit/migratie?status=${s}`} className={`rounded-full border px-3 py-1 ${status === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'}`}>
            <StatusBadge status={s} /> {n}
          </Link>
        ))}
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border bg-muted/60 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Oude URL</th>
              <th scope="col" className="px-4 py-3 font-medium">Nieuw pad</th>
              <th scope="col" className="px-4 py-3 font-medium">HTTP</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((r) => (
              <tr key={r.id}>
                <td className="max-w-xs truncate px-4 py-3 font-mono text-xs" title={r.original_url}>{r.original_url.replace(/^https?:\/\/[^/]+/, '')}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.new_url}</td>
                <td className="px-4 py-3">{r.http_status}</td>
                <td className="px-4 py-3"><StatusBadge status={r.migration_status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.length && <Panel className="border-0"><p className="text-sm text-muted-foreground">Nog geen records.</p></Panel>}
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
