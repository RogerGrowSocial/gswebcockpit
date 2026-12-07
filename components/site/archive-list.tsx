import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

type Item = { id: string; path: string; title: string }

export function ArchiveList({ title, intro, items }: { title: string; intro: string; items: Item[] }) {
  return (
    <>
      <section className="bg-secondary">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-16 md:px-8">
          <h1 className="font-heading text-4xl font-extrabold text-foreground text-balance md:text-5xl">{title}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{intro}</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-14 md:px-8">
        {items.length === 0 ? (
          <p className="text-muted-foreground">Er zijn nog geen items gepubliceerd.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.path}
                  className="group flex h-full items-center justify-between gap-4 rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary"
                >
                  <span className="font-medium text-card-foreground text-pretty">{item.title}</span>
                  <ArrowRight className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
