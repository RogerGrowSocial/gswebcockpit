import Link from 'next/link'

type ReferenceItem = { id: string; path: string; title: string }

function initials(name: string) {
  return name
    .replace(/\b(b\.?v\.?|bv|v\.?o\.?f\.?|en|van|de|der|het)\b/gi, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
}

export function ReferenceGrid({ items }: { items: ReferenceItem[] }) {
  if (!items.length) return null
  return (
    <section aria-labelledby="referenties-overzicht" className="bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-16 md:px-8 md:py-20">
        <div className="flex flex-col gap-2">
          <h2 id="referenties-overzicht" className="font-heading text-3xl font-extrabold text-foreground text-balance">
            Klanten aan het woord
          </h2>
          <p className="max-w-2xl leading-relaxed text-muted-foreground text-pretty">
            {`${items.length} bedrijven delen hoe ze werken met Robaws. Kies een bedrijf om hun ervaring te lezen.`}
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.path}
                className="group flex h-full items-center gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-md bg-secondary font-heading text-sm font-bold text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                >
                  {initials(item.title) || item.title[0]}
                </span>
                <span className="font-medium leading-snug text-card-foreground">{item.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
