import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CheckList, Container, Ctas, Picture, SectionIntro, SmartLink, safeHref } from './primitives'
import type { Item, SectionData } from './types'

function gridCols(count: number) {
  if (count === 2 || count === 4) return 'sm:grid-cols-2'
  if (count === 3) return 'md:grid-cols-3'
  if (count >= 3) return 'sm:grid-cols-2 lg:grid-cols-3'
  return ''
}

function ItemCard({ item, variant }: { item: Item; variant: 'media' | 'feature' | 'article' }) {
  const href = safeHref(item.href)
  const body = (
    <>
      {item.image && variant !== 'feature' && (
        <div className="overflow-hidden rounded-xl bg-secondary">
          <Picture
            image={item.image}
            className={cn(
              'transition-transform duration-500 group-hover:scale-[1.03]',
              variant === 'article' ? 'aspect-[16/10] object-cover' : 'aspect-[4/3] object-contain p-2',
            )}
          />
        </div>
      )}
      {item.image && variant === 'feature' && (
        <img src={item.image.src || '/placeholder.svg'} alt="" loading="lazy" className="size-12 object-contain" />
      )}
      <div className="flex flex-1 flex-col gap-2">
        {item.meta && <p className="text-xs font-semibold uppercase tracking-wider text-primary">{item.meta}</p>}
        <h3 className="flex items-start justify-between gap-3 font-heading text-xl font-bold leading-snug text-foreground text-balance">
          <span>{item.title}</span>
          {href && (
            <ArrowUpRight
              aria-hidden
              className="mt-1 size-5 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
            />
          )}
        </h3>
        {item.text && <p className="leading-relaxed text-muted-foreground text-pretty line-clamp-4">{item.text}</p>}
        {item.list && (
          <div className="pt-2">
            <CheckList items={item.list} />
          </div>
        )}
      </div>
    </>
  )
  const cls = cn(
    'group flex h-full flex-col gap-5 rounded-2xl border border-border bg-card p-5 transition-all md:p-6',
    href && 'hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-foreground/5',
  )
  return href ? (
    <SmartLink href={href} className={cls}>
      {body}
    </SmartLink>
  ) : (
    <div className={cls}>{body}</div>
  )
}

function PricingCard({ item, featured }: { item: Item; featured: boolean }) {
  return (
    <div
      className={cn(
        'flex h-full flex-col gap-6 rounded-2xl border p-6 md:p-8',
        featured ? 'border-primary bg-foreground text-background' : 'border-border bg-card',
      )}
    >
      <div className="flex flex-col gap-2">
        <h3 className={cn('font-heading text-xl font-bold', featured ? 'text-background' : 'text-foreground')}>{item.title}</h3>
        {item.price && (
          <p className={cn('font-heading text-4xl font-extrabold', featured ? 'text-background' : 'text-foreground')}>{item.price}</p>
        )}
        {item.text && <p className={cn('leading-relaxed', featured ? 'text-background/75' : 'text-muted-foreground')}>{item.text}</p>}
      </div>
      {item.list && (
        <ul className="flex flex-1 flex-col gap-3">
          {item.list.map((l, i) => (
            <li key={i} className={cn('flex gap-3 leading-relaxed', featured ? 'text-background' : 'text-foreground')}>
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              {l}
            </li>
          ))}
        </ul>
      )}
      {safeHref(item.href) && (
        <SmartLink
          href={safeHref(item.href)!}
          className={cn(
            'inline-flex items-center justify-center rounded-lg px-5 py-3 font-semibold transition-opacity hover:opacity-90',
            featured ? 'bg-primary text-primary-foreground' : 'border border-border text-foreground',
          )}
        >
          Meer informatie
        </SmartLink>
      )}
    </div>
  )
}

export function CardsSection({ data }: { data: SectionData }) {
  const items = data.items ?? []
  if (!items.length) return null
  const isPricing = items.filter((i) => i.price).length >= 2
  const withImages = items.filter((i) => i.image).length
  const isArticle = data.variant === 'articles' || items.filter((i) => i.meta).length >= items.length / 2
  const smallIcons = withImages > 0 && items.every((i) => !i.image || /icon|\.svg/i.test(i.image.src))
  const variant = isArticle ? 'article' : smallIcons || !withImages ? 'feature' : 'media'
  const featuredIndex = isPricing ? Math.floor(items.length / 2) : -1

  return (
    <section className="py-16 md:py-24">
      <Container className="flex flex-col gap-12">
        {(data.heading || data.eyebrow || data.lead?.length || data.ctas?.length) && (
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <SectionIntro eyebrow={data.eyebrow} heading={data.heading} lead={data.lead} />
            <Ctas ctas={data.ctas?.filter((c) => c.variant === 'link')} />
          </div>
        )}
        <ul className={cn('grid gap-5 md:gap-6', gridCols(items.length))}>
          {items.map((item, i) => (
            <li key={i}>
              {isPricing ? <PricingCard item={item} featured={i === featuredIndex} /> : <ItemCard item={item} variant={variant} />}
            </li>
          ))}
        </ul>
        <Ctas ctas={data.ctas?.filter((c) => c.variant !== 'link')} className="justify-center" />
      </Container>
    </section>
  )
}

export function LogosSection({ data }: { data: SectionData }) {
  const images = data.images ?? []
  if (!images.length) return null
  return (
    <section className="border-y border-border py-12 md:py-16">
      <Container className="flex flex-col gap-10">
        {(data.heading || data.eyebrow) && (
          <p className="text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {data.heading || data.eyebrow}
          </p>
        )}
      </Container>
      <div className="logo-marquee group relative mt-10 overflow-hidden">
        <div className="flex w-max animate-[marquee_45s_linear_infinite] gap-16 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 items-center gap-16">
              {images.slice(0, 24).map((img, i) => (
                <li key={i} className="flex h-14 items-center">
                  <img
                    src={img.src || '/placeholder.svg'}
                    alt={copy === 1 ? '' : img.alt || 'Logo van klant'}
                    loading="lazy"
                    className="h-12 w-auto max-w-[160px] object-contain"
                  />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}

export function FaqSection({ data }: { data: SectionData }) {
  const faqs = data.faqs ?? []
  if (!faqs.length) return null
  return (
    <section className="py-16 md:py-24">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="flex flex-col gap-6 lg:col-span-4">
          <SectionIntro eyebrow={data.eyebrow} heading={data.heading || 'Veelgestelde vragen'} lead={data.lead} />
          <Ctas ctas={data.ctas} />
        </div>
        <div className="flex flex-col divide-y divide-border border-y border-border lg:col-span-8">
          {faqs.map((f, i) => (
            <details key={i} className="group py-1" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-heading text-lg font-bold text-foreground marker:hidden [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary transition-colors group-open:bg-primary">
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180 group-open:text-primary-foreground" />
                </span>
              </summary>
              <p className="pb-6 pr-12 leading-relaxed text-muted-foreground text-pretty">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  )
}
