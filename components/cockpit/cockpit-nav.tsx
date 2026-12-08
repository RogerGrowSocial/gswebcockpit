'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Award, FileText, Globe, Image as ImageIcon, Inbox, LayoutDashboard, Newspaper, Route, ScanSearch } from 'lucide-react'
import { cn } from '@/lib/utils'

const SITE_ITEMS = [
  { href: '/cockpit/website', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/cockpit/paginas', label: "Pagina's", icon: FileText },
  { href: '/cockpit/nieuws', label: 'Nieuws', icon: Newspaper },
  { href: '/cockpit/referenties', label: 'Referenties', icon: Award },
  { href: '/cockpit/media', label: 'Media', icon: ImageIcon },
  { href: '/cockpit/inzendingen', label: 'Inzendingen', icon: Inbox },
  { href: '/cockpit/redirects', label: 'Redirects', icon: Route },
  { href: '/cockpit/migratie', label: 'Migratie', icon: ScanSearch },
]

function NavLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Globe; active: boolean }) {
  return (
    <Link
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
}

export function GsNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="GrowSocial" className="flex gap-1 md:flex-col">
      <NavLink href="/cockpit" label="Alle websites" icon={Globe} active={pathname === '/cockpit' || pathname.startsWith('/cockpit/websites')} />
    </nav>
  )
}

export function CockpitNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Website beheer" className="flex gap-1 overflow-x-auto md:flex-col">
      {SITE_ITEMS.map((item) => (
        <NavLink key={item.href} {...item} active={pathname.startsWith(item.href)} />
      ))}
    </nav>
  )
}
