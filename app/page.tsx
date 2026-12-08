import Link from 'next/link'
import { SITES, type SiteType } from '@/lib/sites'
import { SiteTile } from '@/components/site-tile'
import { AddTile } from '@/components/add-tile'

const FILTERS: { key: 'alles' | SiteType; label: string }[] = [
  { key: 'alles', label: 'Alles' },
  { key: 'website', label: 'Websites' },
  { key: 'webshop', label: 'Webshops' },
]

export default async function Home({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams
  const active = FILTERS.find((f) => f.key === type)?.key ?? 'alles'
  const sites = active === 'alles' ? SITES : SITES.filter((s) => s.type === active)

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-5 py-8 md:px-8 md:py-12">
      <header className="flex items-center gap-3">
        <span aria-hidden className="flex size-9 items-center justify-center rounded-md bg-primary font-heading text-sm font-extrabold text-primary-foreground">
          GS
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-heading text-base font-bold">GS Webcockpit</span>
          <span className="text-xs text-muted-foreground">GrowSocial</span>
        </span>
      </header>

      <main className="flex flex-col gap-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="text-balance font-heading text-3xl font-extrabold tracking-tight md:text-4xl">Websites en webshops</h1>
            <p className="text-muted-foreground">
              {SITES.length} projecten, {SITES.filter((s) => s.type === 'webshop').length} daarvan webshops.
            </p>
          </div>

          <nav aria-label="Filter op type" className="flex gap-1 rounded-full border border-border bg-card p-1">
            {FILTERS.map((f) => (
              <Link
                key={f.key}
                href={f.key === 'alles' ? '/' : `/?type=${f.key}`}
                aria-current={active === f.key ? 'page' : undefined}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  active === f.key ? 'bg-foreground text-card' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {f.label}
              </Link>
            ))}
          </nav>
        </div>

        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sites.map((site) => (
            <li key={site.slug} className="flex">
              <div className="flex w-full">
                <SiteTile site={site} />
              </div>
            </li>
          ))}
          <li className="flex">
            <div className="w-full">
              <AddTile />
            </div>
          </li>
        </ul>
      </main>
    </div>
  )
}
