import { Check, Phone } from 'lucide-react'
import { CONTACT } from '@/lib/nav'
import { cn } from '@/lib/utils'
import { BrochureButton } from '../brochure-dialog'
import { CheckList, Container, Ctas, Eyebrow, Heading, Picture } from './primitives'
import type { Cta, SectionData } from './types'

const TRUST = ['20 jaar software-ervaring', 'Premium partner van Robaws', 'Persoonlijke ondersteuning in Nederland']

const FALLBACK_CTAS: Cta[] = [
  { label: 'Plan een gratis demo', href: '/contact', variant: 'primary' },
  { label: 'Bekijk oplossingen', href: '/oplossingen', variant: 'secondary' },
]

export function HeroSection({ data, isHome }: { data: SectionData; isHome: boolean }) {
  const ctas = data.ctas?.length ? data.ctas : isHome ? FALLBACK_CTAS : []
  const homeDemoCta = ctas.find((c) => c.variant === 'primary' && !c.href.startsWith('tel:')) ?? { label: 'Demo aanvragen', href: CONTACT.demoHref, variant: 'primary' as const }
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
          {isHome ? (
            <div className="flex flex-col items-start gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <Ctas ctas={[homeDemoCta]} />
                <BrochureButton
                  placement="content"
                  className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-6 py-3.5 text-base font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2"
                />
              </div>
              <a href={CONTACT.phoneHref} className="inline-flex items-center gap-2 py-1 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2">
                <Phone aria-hidden className="size-4 text-primary" />
                {CONTACT.phone}
              </a>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Ctas ctas={ctas} />
            </div>
          )}
          {isHome && (
            <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm font-medium text-foreground">
              {TRUST.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check aria-hidden className="size-4 text-success" strokeWidth={3} />
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
        {image && (
          <div className="relative lg:col-span-6">
            {!isHome && <div aria-hidden className="absolute -inset-4 -z-0 rounded-3xl bg-secondary md:-inset-6" />}
            <Picture image={image} eager className={cn('relative object-contain', !isHome && 'rounded-2xl')} />
          </div>
        )}
      </Container>
    </section>
  )
}
