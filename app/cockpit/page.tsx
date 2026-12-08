import Link from 'next/link'
import { ArrowUpRight, Globe, Plus } from 'lucide-react'
import { getCockpit, primaryDomain } from '@/lib/cockpit'
import { switchWebsite } from '@/app/cockpit/websites/actions'
import { PageHeader, Panel, StatusBadge, buttonClass } from '@/components/cockpit/ui'

export const dynamic = 'force-dynamic'

const ENV_LABELS: Record<string, string> = { development: 'Ontwikkeling', test: 'Test', production: 'Productie' }

export default async function GsCockpitHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const { supabase, websites, website: active, isSuperAdmin, profile } = await getCockpit()

  const ids = websites.map((w) => w.id)
  const countBy = async (table: string, filter: (q: any) => any) => {
    if (!ids.length) return new Map<string, number>()
    const { data } = await filter(supabase.from(table).select('website_id').in('website_id', ids))
    const map = new Map<string, number>()
    for (const row of (data ?? []) as { website_id: string }[]) map.set(row.website_id, (map.get(row.website_id) ?? 0) + 1)
    return map
  }

  const [pages, published, newSubs] = await Promise.all([
    countBy('pages', (q) => q.is('deleted_at', null)),
    countBy('pages', (q) => q.is('deleted_at', null).eq('status', 'published')),
    countBy('form_submissions', (q) => q.eq('status', 'new')),
  ])

  const totals = {
    sites: websites.length,
    live: websites.filter((w) => w.status === 'live').length,
    leads: [...newSubs.values()].reduce((a, b) => a + b, 0),
  }

  const firstName = profile?.full_name?.split(' ')[0]

  return (
    <>
      <PageHeader
        title={firstName ? `Welkom terug, ${firstName}` : 'Alle websites'}
        description={`${totals.sites} ${totals.sites === 1 ? 'website' : 'websites'} in beheer, ${totals.live} live, ${totals.leads} nieuwe ${totals.leads === 1 ? 'inzending' : 'inzendingen'}.`}
      >
        {isSuperAdmin && (
          <Link href="/cockpit/websites/nieuw" className={`${buttonClass} gap-2`}>
            <Plus className="size-4" aria-hidden />
            Website toevoegen
          </Link>
        )}
      </PageHeader>

      {error === 'forbidden' && (
        <p role="alert" className="mb-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Je hebt geen rechten voor die actie.
        </p>
      )}

      {websites.length === 0 ? (
        <Panel>
          <h2 className="font-heading text-lg font-bold">Nog geen websites</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {isSuperAdmin
              ? 'Voeg de eerste klantwebsite toe om te beginnen.'
              : 'Je account heeft nog geen rol op een website. Vraag een beheerder om je toe te voegen.'}
          </p>
        </Panel>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {websites.map((w) => {
            const domain = primaryDomain(w)
            const leads = newSubs.get(w.id) ?? 0
            const isActive = active?.id === w.id
            return (
              <li key={w.id}>
                <article className="flex h-full flex-col gap-5 rounded-lg border border-border bg-card p-5 text-card-foreground">
                  <header className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-foreground font-heading text-sm font-bold text-background">
                        {w.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate font-heading text-lg font-bold">{w.name}</h2>
                        <p className="truncate text-xs text-muted-foreground">
                          {w.organization?.name ?? 'Geen klant'} · {ENV_LABELS[w.environment] ?? w.environment}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={w.status} />
                  </header>

                  <dl className="grid grid-cols-3 gap-3 border-y border-border py-4 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">{"Pagina's"}</dt>
                      <dd className="font-heading text-xl font-bold">{pages.get(w.id) ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Gepubliceerd</dt>
                      <dd className="font-heading text-xl font-bold">{published.get(w.id) ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Nieuwe leads</dt>
                      <dd className={`font-heading text-xl font-bold ${leads ? 'text-primary' : ''}`}>{leads}</dd>
                    </div>
                  </dl>

                  <footer className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    {domain ? (
                      <a href={`https://${domain}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                        <Globe className="size-4" aria-hidden />
                        {domain}
                        <ArrowUpRight className="size-3.5" aria-hidden />
                        <span className="sr-only">(opent in nieuw tabblad)</span>
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground">Nog geen domein</span>
                    )}
                    <form action={switchWebsite}>
                      <input type="hidden" name="slug" value={w.slug} />
                      <input type="hidden" name="next" value="/cockpit/website" />
                      <button type="submit" className={isActive ? buttonClass : 'inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary'}>
                        {isActive ? 'Verder beheren' : 'Beheren'}
                      </button>
                    </form>
                  </footer>
                </article>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
