import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { NewsItem } from '@/lib/site'

const dateFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' })

export function formatNewsDate(value: string | null) {
  return value ? dateFormat.format(new Date(value)) : null
}

function NewsCard({ item, large = false }: { item: NewsItem; large?: boolean }) {
  const date = formatNewsDate(item.published_at)
  return (
    <Link
      href={item.path}
      className={`group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary ${large ? 'lg:flex-row' : ''}`}
    >
      <div className={`aspect-[16/9] overflow-hidden bg-secondary ${large ? 'lg:aspect-auto lg:w-3/5' : ''}`}>
        {item.image && (
          <img
            src={item.image}
            alt=""
            loading={large ? 'eager' : 'lazy'}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className={`flex flex-1 flex-col gap-3 p-6 ${large ? 'lg:justify-center lg:p-10' : ''}`}>
        {date && (
          <time dateTime={item.published_at ?? undefined} className="text-xs font-semibold uppercase tracking-wider text-primary">
            {date}
          </time>
        )}
        <h2
          className={`font-heading font-bold leading-snug text-card-foreground text-balance group-hover:text-primary ${large ? 'text-2xl md:text-3xl' : 'text-lg'}`}
        >
          {item.title}
        </h2>
        {item.excerpt && (
          <p className={`text-sm leading-relaxed text-muted-foreground ${large ? 'md:text-base' : 'line-clamp-3'}`}>{item.excerpt}</p>
        )}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-primary">
          Lees verder
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </Link>
  )
}

export function NewsArchive({ title, intro, items }: { title: string; intro: string; items: NewsItem[] }) {
  const [first, ...rest] = items
  return (
    <>
      <section className="bg-secondary">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-16 md:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Nieuws en kennis</p>
          <h1 className="font-heading text-4xl font-extrabold text-foreground text-balance md:text-5xl">{title}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground text-pretty">{intro}</p>
        </div>
      </section>
      <section className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-14 md:px-8">
        {!first ? (
          <p className="text-muted-foreground">Er zijn nog geen berichten gepubliceerd.</p>
        ) : (
          <>
            <NewsCard item={first} large />
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((item) => (
                <li key={item.id}>
                  <NewsCard item={item} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}

export function NewsArticleHeader({ title, date, image, readingMinutes }: { title: string; date: string | null; image: string | null; readingMinutes: number }) {
  const formatted = formatNewsDate(date)
  return (
    <header className="bg-secondary">
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-5 pb-10 pt-12 md:px-8 md:pt-16">
        <nav aria-label="Kruimelpad">
          <Link href="/nieuws" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            <ArrowLeft className="size-4" aria-hidden />
            Alle nieuwsberichten
          </Link>
        </nav>
        <h1 className="font-heading text-3xl font-extrabold leading-tight text-foreground text-balance md:text-5xl">{title}</h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {formatted && <time dateTime={date ?? undefined}>{formatted}</time>}
          {formatted && <span aria-hidden>{'·'}</span>}
          <span>{readingMinutes} min leestijd</span>
          <span aria-hidden>{'·'}</span>
          <span>Probouws</span>
        </p>
      </div>
      {image && (
        <div className="mx-auto max-w-5xl px-5 md:px-8">
          <img src={image} alt="" className="aspect-[16/9] w-full translate-y-8 rounded-xl object-cover shadow-xl shadow-foreground/10" />
        </div>
      )}
    </header>
  )
}

export function RelatedNews({ items }: { items: NewsItem[] }) {
  if (!items.length) return null
  return (
    <section className="border-t border-border bg-secondary">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-14 md:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-heading text-2xl font-bold text-foreground md:text-3xl">Meer nieuws</h2>
          <Link href="/nieuws" className="hidden items-center gap-1.5 text-sm font-semibold text-primary hover:underline sm:inline-flex">
            Alle berichten
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <NewsCard item={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
