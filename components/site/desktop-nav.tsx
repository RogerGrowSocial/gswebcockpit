'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, ChevronDown, Phone } from 'lucide-react'
import { AUDIENCE_GROUPS, CONTACT, FEATURE_LINKS, MAIN_NAV, MORE_LINKS, type MegaKey, type NavLink } from '@/lib/nav'

export function DesktopNav() {
  const [open, setOpen] = useState<MegaKey | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(null)
  const navRef = useRef<HTMLElement>(null)
  const pathname = usePathname()

  useEffect(() => setOpen(null), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    const onClick = (e: MouseEvent) => !navRef.current?.contains(e.target as Node) && setOpen(null)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [open])

  const enter = (key: MegaKey) => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpen(key)
  }
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(null), 150)
  }

  return (
    <nav ref={navRef} aria-label="Hoofdmenu" className="hidden xl:block" onMouseLeave={leave}>
      <ul className="flex items-center gap-1">
        {MAIN_NAV.map((item) =>
          item.mega ? (
            <li key={item.label} onMouseEnter={() => enter(item.mega)}>
              <button
                type="button"
                aria-expanded={open === item.mega}
                aria-controls={`mega-${item.mega}`}
                onClick={() => setOpen((v) => (v === item.mega ? null : item.mega))}
                className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:text-primary aria-expanded:text-primary"
              >
                {item.label}
                <ChevronDown className={`size-4 transition-transform ${open === item.mega ? 'rotate-180' : ''}`} aria-hidden />
              </button>
            </li>
          ) : (
            <li key={item.href} onMouseEnter={leave}>
              <Link
                href={item.href}
                aria-current={pathname === item.href ? 'page' : undefined}
                className="rounded-md px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:text-primary aria-[current=page]:text-primary"
              >
                {item.label}
              </Link>
            </li>
          ),
        )}
      </ul>

      {open && (
        <div
          id={`mega-${open}`}
          onMouseEnter={() => enter(open)}
          className="absolute inset-x-0 top-full border-y border-border bg-background shadow-xl shadow-foreground/5 animate-in fade-in slide-in-from-top-1 duration-150"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-[1fr_20rem] gap-10 px-8 py-8">
            {open === 'audience' && <AudiencePanel />}
            {open === 'features' && <LinkGrid eyebrow="Functies" links={FEATURE_LINKS} />}
            {open === 'more' && <LinkGrid eyebrow="Ontdek Probouws" links={MORE_LINKS} />}
            <Promo kind={open} />
          </div>
        </div>
      )}
    </nav>
  )
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{children}</p>
}

function AudiencePanel() {
  return (
    <div className="flex flex-col gap-5">
      <Eyebrow>Je bent actief in de</Eyebrow>
      <div className="grid grid-cols-3 gap-8">
        {AUDIENCE_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-3">
            <p className="font-heading text-base font-bold text-primary">{group.title}</p>
            <ul className="flex flex-col gap-1">
              {group.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block py-1 text-sm text-foreground transition-colors hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

function LinkGrid({ eyebrow, links }: { eyebrow: string; links: NavLink[] }) {
  return (
    <div className="flex flex-col gap-5">
      <Eyebrow>{eyebrow}</Eyebrow>
      <ul className="grid grid-cols-2 gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group flex flex-col gap-0.5 rounded-lg p-3 transition-colors hover:bg-secondary">
              <span className="font-heading text-sm font-bold text-foreground group-hover:text-primary">{l.label}</span>
              {l.description && <span className="text-sm text-muted-foreground">{l.description}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Promo({ kind }: { kind: MegaKey }) {
  const copy = {
    audience: { eyebrow: 'Alles-in-één software', title: 'Alles voor je bouwbedrijf in één systeem', text: 'Van calculatie en planning tot werkbonnen, service en nacalculatie.', more: { label: 'Bekijk alle oplossingen', href: '/oplossingen' } },
    features: { eyebrow: 'Functies', title: 'Van offerte tot nacalculatie in één pakket', text: 'Ontdek wat Probouws voor jouw werkdag kan betekenen.', more: { label: 'Bekijk alle functies', href: '/functie' } },
    more: { eyebrow: 'Direct contact', title: CONTACT.phone, text: CONTACT.hours, more: null },
  }[kind]

  return (
    <aside className="flex flex-col gap-3 rounded-xl bg-secondary p-6">
      <Eyebrow>{copy.eyebrow}</Eyebrow>
      {kind === 'more' ? (
        <a href={CONTACT.phoneHref} className="flex items-center gap-2 font-heading text-2xl font-bold text-foreground hover:text-primary">
          <Phone className="size-5 text-primary" aria-hidden />
          {copy.title}
        </a>
      ) : (
        <p className="font-heading text-xl font-bold leading-snug text-balance text-foreground">{copy.title}</p>
      )}
      <p className="text-sm leading-relaxed text-muted-foreground">{copy.text}</p>
      <div className="mt-auto flex flex-col gap-2 pt-2">
        {copy.more && (
          <Link href={copy.more.href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            {copy.more.label}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
        <Link
          href={CONTACT.demoHref}
          className="inline-flex justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Gratis demo
        </Link>
      </div>
    </aside>
  )
}
