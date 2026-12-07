'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FileText, Inbox, LayoutDashboard, Route, ScanSearch } from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/cockpit', label: 'Overzicht', icon: LayoutDashboard },
  { href: '/cockpit/paginas', label: "Pagina's", icon: FileText },
  { href: '/cockpit/inzendingen', label: 'Inzendingen', icon: Inbox },
  { href: '/cockpit/redirects', label: 'Redirects', icon: Route },
  { href: '/cockpit/migratie', label: 'Migratie', icon: ScanSearch },
]

export function CockpitNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Cockpit" className="flex gap-1 overflow-x-auto md:flex-col">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === '/cockpit' ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
              active ? 'bg-primary text-primary-foreground' : 'text-background/75 hover:bg-background/10 hover:text-background',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
