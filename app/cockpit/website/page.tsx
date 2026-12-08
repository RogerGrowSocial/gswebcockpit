import Link from 'next/link'
import { getCockpit } from '@/lib/cockpit'
import { PageHeader, Panel, StatusBadge, formatDate } from '@/components/cockpit/ui'

export const dynamic = 'force-dynamic'

export default async function CockpitHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const { supabase, website } = await getCockpit()

  if (!website) {
    return (
      <Panel>
        <h1 className="font-heading text-xl font-bold">Nog geen toegang</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Je account is aangemaakt, maar je hebt nog geen rol op een website. Vraag een beheerder om je toe te voegen.
        </p>
      </Panel>
    )
  }

  const count = (table: string, filter?: (q: any) => any) => {
    let q = supabase.from(table).select('id', { count: 'exact', head: true }).eq('website_id', website.id)
    if (filter) q = filter(q)
    return q.then((r: { count: number | null }) => r.count ?? 0)
  }

  const [pages, published, newSubs, redirects, migrated, recent] = await Promise.all([
    count('pages', (q) => q.is('deleted_at', null)),
    count('pages', (q) => q.is('deleted_at', null).eq('status', 'published')),
    count('form_submissions', (q) => q.eq('status', 'new')),
    count('redirects', (q) => q.eq('is_active', true)),
    count('migration_records'),
    supabase
      .from('form_submissions')
      .select('id, data, status, created_at, page_path')
      .eq('website_id', website.id)
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const stats = [
    { label: "Pagina's", value: pages, detail: `${published} gepubliceerd`, href: '/cockpit/paginas' },
    { label: 'Nieuwe inzendingen', value: newSubs, detail: 'Wachten op opvolging', href: '/cockpit/inzendingen' },
    { label: 'Actieve redirects', value: redirects, detail: 'Oude URLs doorverwezen', href: '/cockpit/redirects' },
    { label: 'Gemigreerde URLs', value: migrated, detail: 'Uit de oude website', href: '/cockpit/migratie' },
  ]

  return (
    <>
      <PageHeader title={website.name} description="Beheer de inhoud, formulieren en migratie van deze website.">
        <StatusBadge status={website.status} />
      </PageHeader>
      {error === 'forbidden' && (
        <p role="alert" className="mb-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Je hebt geen rechten voor die actie.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-1 font-heading text-3xl font-bold text-card-foreground">{s.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{s.detail}</p>
          </Link>
        ))}
      </div>
      <Panel className="mt-6">
        <h2 className="font-heading text-lg font-bold">Laatste inzendingen</h2>
        {recent.data?.length ? (
          <ul className="mt-3 divide-y divide-border">
            {recent.data.map((s) => {
              const d = s.data as Record<string, string>
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-medium">{d.name} <span className="text-muted-foreground">{d.company}</span></span>
                  <span className="flex items-center gap-3 text-muted-foreground">
                    {formatDate(s.created_at)} <StatusBadge status={s.status} />
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nog geen inzendingen.</p>
        )}
      </Panel>
    </>
  )
}
