'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, Menu, Phone, X } from 'lucide-react'
import { AUDIENCE_GROUPS, CONTACT, FEATURE_LINKS, MAIN_NAV, MORE_LINKS, type MegaKey } from '@/lib/nav'

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState<MegaKey | null>(null)
  const pathname = usePathname()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="flex size-10 items-center justify-center rounded-md border border-border text-foreground"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        <span className="sr-only">{open ? 'Menu sluiten' : 'Menu openen'}</span>
      </button>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobiel menu"
          className="absolute inset-x-0 top-full flex h-[calc(100dvh-4.5rem)] flex-col overflow-y-auto border-t border-border bg-background"
        >
          <ul className="flex flex-col px-5 py-2">
            {MAIN_NAV.map((item) =>
              item.mega ? (
                <li key={item.label} className="border-b border-border">
                  <button
                    type="button"
                    aria-expanded={section === item.mega}
                    onClick={() => setSection((v) => (v === item.mega ? null : item.mega))}
                    className="flex w-full items-center justify-between py-4 text-left font-heading text-base font-bold text-foreground"
                  >
                    {item.label}
                    <ChevronDown className={`size-5 transition-transform ${section === item.mega ? 'rotate-180 text-primary' : ''}`} aria-hidden />
                  </button>
                  {section === item.mega && <MobilePanel kind={item.mega} />}
                </li>
              ) : (
                <li key={item.href} className="border-b border-border">
                  <Link href={item.href} className="block py-4 font-heading text-base font-bold text-foreground">
                    {item.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
          <div className="mt-auto flex flex-col gap-3 bg-secondary px-5 py-6">
            <Link
              href={CONTACT.demoHref}
              className="inline-flex justify-center rounded-md bg-primary px-4 py-3 text-base font-semibold text-primary-foreground"
            >
              Gratis demo aanvragen
            </Link>
            <a href={CONTACT.phoneHref} className="inline-flex items-center justify-center gap-2 py-2 text-sm font-semibold text-foreground">
              <Phone className="size-4 text-primary" aria-hidden />
              {CONTACT.phone}
            </a>
          </div>
        </nav>
      )}
    </div>
  )
}

function MobilePanel({ kind }: { kind: MegaKey }) {
  if (kind === 'audience') {
    return (
      <div className="flex flex-col gap-5 pb-5">
        {AUDIENCE_GROUPS.map((g) => (
          <div key={g.title} className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">{g.title}</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block py-1.5 text-sm text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <Link href="/oplossingen" className="text-sm font-semibold text-primary">
          Bekijk alle oplossingen
        </Link>
      </div>
    )
  }
  const links = kind === 'features' ? FEATURE_LINKS : MORE_LINKS
  return (
    <ul className="flex flex-col pb-4">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className="flex flex-col py-2">
            <span className="text-sm font-semibold text-foreground">{l.label}</span>
            {l.description && <span className="text-sm text-muted-foreground">{l.description}</span>}
          </Link>
        </li>
      ))}
      {kind === 'features' && (
        <li>
          <Link href="/functie" className="block py-2 text-sm font-semibold text-primary">
            Bekijk alle functies
          </Link>
        </li>
      )}
    </ul>
  )
}
