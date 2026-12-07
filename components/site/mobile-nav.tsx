'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { MAIN_NAV } from '@/lib/nav'

export function MobileNav() {
  const [open, setOpen] = useState(false)
  return (
    <div className="lg:hidden">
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
        <nav id="mobile-menu" aria-label="Mobiel menu" className="absolute inset-x-0 top-full border-b border-border bg-background">
          <ul className="flex flex-col px-5 py-3">
            {[...MAIN_NAV, { label: 'Demo aanvragen', href: '/contact' }].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-border py-3 text-base font-medium text-foreground last:border-0"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  )
}
