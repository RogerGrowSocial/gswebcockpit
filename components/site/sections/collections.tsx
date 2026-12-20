import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CalendarDays,
  ChevronDown,
  Clock,
  FileText,
  FolderKanban,
  Package,
  Receipt,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from 'lucide-react'
import { WappyPhone } from './wappy-phone'
import { cn } from '@/lib/utils'
import { CheckList, Container, Ctas, Picture, SectionIntro, SmartLink, safeHref } from './primitives'
import { PricingGrid } from './pricing'
import type { Item, SectionData } from './types'

function gridCols(count: number) {
  if (count === 2 || count === 4) return 'sm:grid-cols-2'
  if (count === 3) return 'md:grid-cols-3'
  if (count >= 3) return 'sm:grid-cols-2 lg:grid-cols-3'
  return ''
}

const FEATURE_ICONS: [RegExp, LucideIcon][] = [
  [/project/i, FolderKanban],
  [/calculat/i, Calculator],
  [/offerte/i, FileText],
  [/planning/i, CalendarDays],
  [/werkbon|app|mobiel/i, Smartphone],
  [/factur/i, Receipt],
  [/uren|hrm/i, Clock],
  [/materieel|voorraad|artikel/i, Package],
  [/wkb|kwaliteit/i, ShieldCheck],
]

function featureIcon(title: string) {
  return FEATURE_ICONS.find(([re]) => re.test(title))?.[1] ?? null
}

function ItemCard({ item, variant }: { item: Item; variant: 'media' | 'feature' | 'article' }) {
  const href = safeHref(item.href)
  const isFunctionLink = variant === 'feature' && Boolean(href?.startsWith('/functie'))
  const FeatureIcon = variant === 'feature' && !item.image ? featureIcon(item.title) : null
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
      {!item.image && variant === 'feature' && FeatureIcon && (
        <span aria-hidden className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <FeatureIcon className="size-5" />
        </span>
      )}
      <div className="flex flex-1 flex-col gap-2">
        {item.meta && <p className="text-xs font-semibold uppercase tracking-wider text-primary">{item.meta}</p>}
        <h3 className="flex items-start justify-between gap-3 font-heading text-xl font-bold leading-snug text-foreground text-balance">
          <span>{item.title}</span>
          {href && !isFunctionLink && (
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
        {isFunctionLink && (
          <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-primary">
            Bekijk functie
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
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

function SectorBand({ items }: { items: Item[] }) {
  return (
    <ul className={cn('grid gap-5 md:gap-6', gridCols(items.length))}>
      {items.map((item, i) => {
        const href = safeHref(item.href)
        const inner = (
          <>
            {item.image && (
              <img
                src={item.image.src || '/placeholder.svg'}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            )}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/40 to-foreground/0" />
            <div className="relative mt-auto flex flex-col gap-2 p-6 text-background md:p-7">
              <h3 className="font-heading text-2xl font-bold text-white">{item.title}</h3>
              {item.text && <p className="leading-relaxed text-background/85 text-pretty">{item.text}</p>}
              {href && (
                <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold">
                  Meer over {item.title.toLowerCase()}
                  <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              )}
            </div>
          </>
        )
        const cls = 'group relative flex aspect-[4/5] overflow-hidden rounded-2xl bg-foreground md:aspect-[3/4]'
        return (
          <li key={i}>
            {href ? (
              <SmartLink href={href} className={cls}>
                {inner}
              </SmartLink>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function CardsSection({ data }: { data: SectionData }) {
  const items = data.items ?? []
  if (!items.length) return null
  const isSectors = data.variant === 'sectors'
  const isPricing = items.filter((i) => i.price).length >= 2
  const withImages = items.filter((i) => i.image).length
  const isArticle = data.variant === 'articles' || items.filter((i) => i.meta).length >= items.length / 2
  const smallIcons = withImages > 0 && items.every((i) => !i.image || /icon|\.svg/i.test(i.image.src))
  const variant = isArticle ? 'article' : smallIcons || !withImages ? 'feature' : 'media'

  if (data.highlight?.value && !isPricing) {
    return (
      <section className="py-16 md:py-24">
        <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="flex flex-col gap-6">
            <SectionIntro eyebrow={data.eyebrow} heading={data.heading} lead={data.lead} />
            <p className="flex flex-col gap-1 self-start rounded-xl border border-border bg-card px-5 py-4">
              <strong className="font-heading text-2xl font-bold text-primary">{data.highlight.value}</strong>
              {data.highlight.label && <span className="text-sm text-muted-foreground">{data.highlight.label}</span>}
            </p>
            <CheckList items={data.checks} />
            <Ctas ctas={data.ctas} className="pt-2" />
          </div>
          <WappyPhone items={items} />
        </Container>
      </section>
    )
  }

  return (
    <section className="py-16 md:py-24">
      <Container className="flex flex-col gap-12">
        {(data.heading || data.eyebrow || data.lead?.length || data.ctas?.length) && (
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="flex flex-col gap-6">
              <SectionIntro eyebrow={data.eyebrow} heading={data.heading} lead={data.lead} />
              {data.highlight?.value && (
                <p className="flex flex-col gap-1">
                  <strong className="font-heading text-2xl font-bold text-primary">{data.highlight.value}</strong>
                  {data.highlight.label && <span className="text-sm text-muted-foreground">{data.highlight.label}</span>}
                </p>
              )}
              {!!data.checks?.length && <CheckList items={data.checks} />}
            </div>
            <Ctas ctas={data.ctas?.filter((c) => c.variant === 'link')} />
          </div>
        )}
        {isSectors ? (
          <SectorBand items={items} />
        ) : isPricing ? (
          <PricingGrid items={items} gridClassName={gridCols(items.length)} />
        ) : (
          <ul className={cn('grid gap-5 md:gap-6', gridCols(items.length))}>
            {items.map((item, i) => (
              <li key={i}>
                <ItemCard item={item} variant={variant} />
              </li>
            ))}
          </ul>
        )}
        <Ctas ctas={data.ctas?.filter((c) => c.variant !== 'link')} className="justify-center" />
      </Container>
    </section>
  )
}

export function LogosSection({ data }: { data: SectionData }) {
  const images = data.images ?? []
  if (!images.length) return null
  const label = data.heading || data.eyebrow || data.lead?.[0]
  return (
    <section className="border-y border-border py-12 md:py-16">
      {label && (
        <Container>
          <p className="mb-10 text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        </Container>
      )}
      <div className="logo-marquee group relative overflow-hidden">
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
