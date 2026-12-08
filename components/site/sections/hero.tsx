import { cn } from '@/lib/utils'
import { CheckList, Container, Ctas, Eyebrow, Heading, Picture } from './primitives'
import type { Cta, SectionData } from './types'

const FALLBACK_CTAS: Cta[] = [
  { label: 'Plan een gratis demo', href: '/contact', variant: 'primary' },
  { label: 'Bekijk oplossingen', href: '/oplossingen', variant: 'secondary' },
]

export function HeroSection({ data, isHome }: { data: SectionData; isHome: boolean }) {
  const ctas = data.ctas?.length ? data.ctas : isHome ? FALLBACK_CTAS : []
  const lead = (data.lead ?? []).slice(0, isHome ? 2 : 3)
  const image = data.image

  return (
    <section className="relative overflow-hidden border-b border-border bg-background">
      <Container
        className={cn(
          'grid items-center gap-12 py-14 md:py-20',
          image ? 'lg:grid-cols-12 lg:gap-16' : '',
          isHome && 'md:py-24 lg:py-28',
        )}
      >
        <div className={cn('flex flex-col gap-6', image ? 'lg:col-span-6' : 'max-w-4xl')}>
          {data.eyebrow && <Eyebrow>{data.eyebrow}</Eyebrow>}
          <Heading level={1} className={cn(!isHome && 'md:text-5xl lg:text-[3.5rem]')}>
            {data.heading}
          </Heading>
          {lead.map((p, i) => (
            <p key={i} className="max-w-2xl text-lg leading-relaxed text-muted-foreground text-pretty md:text-xl">
              {p}
            </p>
          ))}
          {data.checks?.length ? (
            <div className="max-w-xl">
              <CheckList items={data.checks.slice(0, 6)} />
            </div>
          ) : null}
          <Ctas ctas={ctas} className="pt-2" />
        </div>
        {image && (
          <div className="relative lg:col-span-6">
            <div aria-hidden className="absolute -inset-4 -z-0 rounded-3xl bg-secondary md:-inset-6" />
            <Picture image={image} eager className="relative rounded-2xl object-contain" />
          </div>
        )}
      </Container>
    </section>
  )
}
