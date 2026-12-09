'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react'
import { CONTACT } from '@/lib/nav'
import { BrochureButton } from './brochure-dialog'

const COLUMNS: { title: string; links: { label: string; href: string }[]; more?: { label: string; href: string } }[] = [
  {
    title: 'Software voor',
    links: [
      { label: 'Bouwsoftware', href: '/oplossingen/erp-software-bouw' },
      { label: 'Software voor installateurs', href: '/oplossingen/erp-software-installatiebedrijven' },
      { label: 'Software voor infra', href: '/oplossingen/software-voor-infra' },
      { label: 'Onderhoudssoftware technische dienst', href: '/onderhoud-software-technische-dienst' },
    ],
    more: { label: 'Alle branches', href: '/oplossingen' },
  },
  {
    title: 'Functies',
    links: [
      { label: 'Projectbeheer', href: '/functie/projecten' },
      { label: 'Planning', href: '/functie/planning' },
      { label: 'Offertes', href: '/functie/offertes' },
      { label: 'Facturatie', href: '/functie/facturatie' },
      { label: 'Urenregistratie en HRM', href: '/functie/urenregistratie-en-hrm' },
      { label: 'Mobiele werkbon', href: '/functie/mobiele-werkbon' },
      { label: 'Wkb software', href: '/functie/wet-kwaliteitsborging-wkb' },
    ],
    more: { label: 'Alle functies', href: '/functies' },
  },
  {
    title: 'Populair',
    links: [
      { label: 'Calculatie software bouw', href: '/calculatie-software-bouw' },
      { label: 'Planningsprogramma bouw', href: '/planningsprogramma-bouw' },
      { label: 'Overall planning bouw', href: '/overall-planning-bouw' },
      { label: 'Calculatie software installateur', href: '/calculatie-software-installateur' },
      { label: 'Planning software installatie', href: '/planning-software-installatiebedrijf' },
      { label: 'Calculatie software elektrotechniek', href: '/calculatie-software-elektrotechniek' },
      { label: 'Software materieelbeheer', href: '/software-materieelbeheer' },
    ],
  },
  {
    title: 'Probouws',
    links: [
      { label: 'Over ons', href: '/over-ons' },
      { label: 'Robaws', href: '/robaws' },
      { label: 'Wappy', href: '/wappy' },
      { label: 'Prijzen', href: '/prijzen' },
      { label: 'Referenties', href: '/referenties' },
      { label: 'Integraties', href: '/integraties' },
      { label: "Video's", href: '/videos' },
      { label: 'Kennisbank', href: '/kennisbank' },
      { label: 'Agenda', href: '/agenda' },
      { label: 'Support', href: '/support' },
      { label: 'Contact', href: '/contact' },
    ],
  },
]

const BADGES = [
  { label: 'Exact Online', href: '/integratie/exact-online' },
  { label: 'Twinfield', href: '/integratie/twinfield' },
  { label: 'SnelStart', href: '/integratie/snelstart' },
  { label: 'Visma Yuki', href: '/integratie/visma-yuki' },
  { label: 'Microsoft 365', href: '/integratie/microsoft-365' },
]

export function SiteFooter() {
  const pathname = usePathname()
  return (
    <footer aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Footer Probouws
      </h2>

      {pathname !== '/' && (
      <section className="bg-background px-5 pb-16 md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 rounded-3xl bg-navy p-8 text-navy-foreground md:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="font-heading text-3xl font-bold leading-tight text-navy-foreground text-balance md:text-4xl">
              Klaar voor software die écht past bij jouw bouw- of installatiebedrijf?
            </p>
            <p className="text-base leading-relaxed text-navy-foreground/80 text-pretty">
              Plan een gratis demo van Robaws. We laten in 30 minuten zien hoe je projecten, planning en facturatie in één systeem regelt.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <Link
              href={CONTACT.demoHref}
              className="inline-flex justify-center rounded-md bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Gratis demo aanvragen
            </Link>
            <BrochureButton
              placement="footer"
              className="inline-flex justify-center rounded-md border border-navy-foreground/30 px-6 py-3.5 text-sm font-semibold text-navy-foreground transition-colors hover:bg-navy-foreground/10"
            />
            <a
              href={CONTACT.phoneHref}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-navy-foreground/30 px-6 py-3.5 text-sm font-semibold text-navy-foreground transition-colors hover:bg-navy-foreground/10"
            >
              <Phone className="size-4" aria-hidden />
              {CONTACT.phone}
            </a>
          </div>
        </div>
      </section>
      )}

      <div className="bg-foreground text-background">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2 md:px-8 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-5">
            <img src="/images/probouws-logo-white.svg" alt="Probouws, online software voor bouw en techniek" className="h-9 w-auto self-start" />
            <p className="max-w-sm text-sm leading-relaxed text-background/70">
              Probouws is premium partner van Robaws: de alles-in-één bedrijfssoftware voor bouw, installatie en infra. Van calculatie en planning tot werkbon en factuur, met implementatie en begeleiding in heel Nederland.
            </p>
            <div className="flex flex-col gap-2 text-sm">
              <address className="flex items-start gap-2 not-italic text-background/80">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span>
                  Probouws B.V.
                  <br />
                  Broekwal 62a, 5268 HD Helvoirt
                </span>
              </address>
              <p className="flex items-center gap-2 text-background/80">
                <Clock className="size-4 text-primary" aria-hidden />
                Ma t/m vr van 08:00 tot 17:00 uur
              </p>
              <a href={CONTACT.phoneHref} className="flex items-center gap-2 text-background/80 hover:text-background">
                <Phone className="size-4 text-primary" aria-hidden />
                {CONTACT.phone}
              </a>
              <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 text-background/80 hover:text-background">
                <Mail className="size-4 text-primary" aria-hidden />
                {CONTACT.email}
              </a>
              <a
                href="https://www.linkedin.com/company/98967591/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 self-start rounded-full border border-background/20 px-3 py-1.5 text-xs font-semibold text-background/80 hover:border-primary hover:text-background"
              >
                <ExternalLink className="size-3.5" aria-hidden />
                Volg ons op LinkedIn
              </a>
            </div>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
              <p className="font-heading text-sm font-bold text-background">{col.title}</p>
              <ul className="flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-background/70 transition-colors hover:text-background">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              {col.more && (
                <Link href={col.more.href} className="text-sm font-semibold text-primary hover:underline">
                  {col.more.label}
                </Link>
              )}
            </nav>
          ))}
        </div>

        <div className="mx-auto flex max-w-7xl flex-col gap-3 border-t border-background/10 px-5 py-6 md:flex-row md:items-center md:px-8">
          <p className="text-sm text-background/70">Premium partner van Robaws. Koppelt met je boekhouding en tools:</p>
          <ul className="flex flex-wrap gap-2">
            {BADGES.map((b) => (
              <li key={b.href}>
                <Link href={b.href} className="inline-flex rounded-full border border-background/20 px-3 py-1 text-xs font-medium text-background/80 hover:border-primary hover:text-background">
                  {b.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-background/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-5 text-xs text-background/60 md:flex-row md:items-center md:justify-between md:px-8">
            <p>
              {'© '}
              {new Date().getFullYear()} Probouws B.V. Alle rechten voorbehouden.
            </p>
            <ul className="flex flex-wrap gap-4">
              <li><Link href="/kennisbank/veelgestelde-vragen" className="hover:text-background">Veelgestelde vragen</Link></li>
              <li><Link href="/sitemap.xml" className="hover:text-background">Sitemap</Link></li>
            </ul>
            <p>
              Website en online marketing door{' '}
              <a href="https://www.growsocialmedia.nl/" className="underline hover:text-background">
                GrowSocial online marketingbureau
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
