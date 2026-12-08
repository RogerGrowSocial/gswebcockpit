import { Quote } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BlockView, CheckList, Container, Ctas, Eyebrow, Heading, Picture, SectionIntro } from './primitives'
import type { SectionData } from './types'

export function SplitSection({ data, flip }: { data: SectionData; flip: boolean }) {
  return (
    <section className="py-16 md:py-24">
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className={cn('flex flex-col gap-6', flip && 'lg:order-2')}>
          {data.logo && <img src={data.logo.src} alt={data.logo.alt} loading="lazy" className="h-10 w-auto self-start object-contain" />}
          <SectionIntro eyebrow={data.eyebrow} heading={data.heading} lead={data.lead} />
          <CheckList items={data.checks} />
          <Ctas ctas={data.ctas} className="pt-2" />
        </div>
        {data.image && (
          <div className={cn('relative', flip && 'lg:order-1')}>
            <Picture image={data.image} className="rounded-2xl bg-secondary object-contain" />
          </div>
        )}
      </Container>
    </section>
  )
}

export function ChecklistSection({ data }: { data: SectionData }) {
  return (
    <section className="py-16 md:py-24">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <SectionIntro eyebrow={data.eyebrow} heading={data.heading} lead={data.lead} />
          <Ctas ctas={data.ctas} />
        </div>
        <div className="rounded-2xl border border-border p-6 md:p-10 lg:col-span-7">
          <CheckList items={data.checks} columns />
        </div>
      </Container>
    </section>
  )
}

export function ProseSection({ data }: { data: SectionData }) {
  const blocks = data.blocks?.length
    ? data.blocks
    : [
        ...(data.lead ?? []).map((text) => ({ type: 'paragraph' as const, text })),
        ...(data.checks?.length ? [{ type: 'list' as const, items: data.checks }] : []),
        ...(data.image ? [{ type: 'image' as const, ...data.image }] : []),
      ]
  if (!data.heading && !blocks.length) return null
  return (
    <section className="py-14 md:py-20">
      <Container>
        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          {data.eyebrow && <Eyebrow>{data.eyebrow}</Eyebrow>}
          {data.heading && <Heading level={data.level === 1 ? 1 : 2}>{data.heading}</Heading>}
          {blocks.map((b, i) => (
            <BlockView key={i} block={b} />
          ))}
          <Ctas ctas={data.ctas} className="pt-2" />
        </div>
      </Container>
    </section>
  )
}

export function QuoteSection({ data }: { data: SectionData }) {
  const q = data.quote
  if (!q) return null
  const hasIntro = Boolean(data.lead?.length || data.ctas?.length || data.checks?.length)
  const figure = (
    <figure className={cn('flex flex-col gap-8', hasIntro ? 'h-full justify-between rounded-3xl bg-navy p-8 md:p-12' : 'mx-auto max-w-4xl items-center text-center')}>
      <Quote aria-hidden className="size-10 fill-primary text-primary" />
      <blockquote
        className={cn(
          'font-heading font-bold leading-snug text-balance',
          hasIntro ? 'text-xl text-navy-foreground md:text-2xl' : 'text-2xl text-foreground md:text-3xl',
        )}
      >
        {q.text}
      </blockquote>
      {(q.author || q.role) && (
        <figcaption className="flex items-center gap-4 text-left">
          {q.image && (
            <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-background p-2">
              <img src={q.image.src || '/placeholder.svg'} alt="" loading="lazy" className="max-h-full w-auto object-contain" />
            </span>
          )}
          <div className="flex flex-col">
            {q.author && <span className={cn('font-semibold', hasIntro ? 'text-navy-foreground' : 'text-foreground')}>{q.author}</span>}
            {q.role && <span className={cn('text-sm', hasIntro ? 'text-navy-foreground/70' : 'text-muted-foreground')}>{q.role}</span>}
          </div>
        </figcaption>
      )}
    </figure>
  )
  return (
    <section className="py-16 md:py-24">
      <Container>
        {hasIntro ? (
          <div className="grid items-stretch gap-8 rounded-3xl border border-border bg-card p-4 md:p-6 lg:grid-cols-2 lg:gap-12">
            <div className="flex flex-col justify-center gap-6 p-4 md:p-8">
              <SectionIntro eyebrow={data.eyebrow} heading={data.heading || 'Wat klanten zeggen'} lead={data.lead} />
              <CheckList items={data.checks} />
              <Ctas ctas={data.ctas} />
            </div>
            {figure}
          </div>
        ) : (
          figure
        )}
      </Container>
    </section>
  )
}

function toEmbed(src: string) {
  try {
    const url = new URL(src.startsWith('//') ? `https:${src}` : src)
    const host = url.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const id = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop()
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null
    }
    if (host.endsWith('vimeo.com')) {
      const id = url.pathname.split('/').filter(Boolean).pop()
      return id ? `https://player.vimeo.com/video/${id}` : null
    }
  } catch {}
  return null
}

function toFileUrl(src: string) {
  try {
    const url = new URL(src.startsWith('//') ? `https:${src}` : src)
    return /\.(mp4|webm|m4v|mov)$/i.test(url.pathname) ? url.toString() : null
  } catch {
    return null
  }
}

export function VideoSection({ data }: { data: SectionData }) {
  const embed = data.video ? toEmbed(data.video) : null
  const file = !embed && data.video ? toFileUrl(data.video) : null
  const lead = data.lead ?? []
  if (!embed && !file && lead.length === 0) return null
  const title = data.heading || 'Video'
  return (
    <section className="py-12 md:py-16">
      <Container className="flex flex-col gap-12">
        {(embed || file) && (
          <div className="mx-auto aspect-video w-full max-w-5xl overflow-hidden rounded-2xl bg-foreground shadow-sm ring-1 ring-border">
            {embed ? (
              <iframe
                src={embed}
                title={title}
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                className="size-full"
              />
            ) : (
              <video
                src={file!}
                controls
                playsInline
                preload="metadata"
                aria-label={title}
                className="size-full bg-foreground object-contain"
              >
                <a href={file!}>Download de video</a>
              </video>
            )}
          </div>
        )}
        {lead.length > 0 && (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            <h2 className="font-heading text-2xl font-extrabold text-foreground">Beschrijving</h2>
            {lead.map((p, i) => (
              <p key={i} className="text-lg leading-relaxed text-muted-foreground text-pretty">
                {p}
              </p>
            ))}
          </div>
        )}
      </Container>
    </section>
  )
}

export function CtaSection({ data }: { data: SectionData }) {
  const ctas = data.ctas?.length ? data.ctas : [{ label: 'Plan een gratis demo', href: '/contact', variant: 'primary' as const }]
  return (
    <section className="py-12 md:py-16">
      <Container>
        <div className="flex flex-col items-start justify-between gap-8 rounded-3xl bg-foreground px-6 py-12 md:flex-row md:items-center md:px-14 md:py-16">
          <div className="flex max-w-2xl flex-col gap-4">
            {data.eyebrow && <p className="text-sm font-semibold uppercase tracking-wider text-accent">{data.eyebrow}</p>}
            {data.heading && (
              <h2 className="font-heading text-3xl font-extrabold leading-tight text-background text-balance md:text-4xl">
                {data.heading}
              </h2>
            )}
            {data.lead?.map((p, i) => (
              <p key={i} className="text-lg leading-relaxed text-background/75 text-pretty">
                {p}
              </p>
            ))}
          </div>
          <Ctas ctas={ctas} inverted className="shrink-0" />
        </div>
      </Container>
    </section>
  )
}
