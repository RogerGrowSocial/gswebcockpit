import Link from 'next/link'
import { MAIN_NAV } from '@/lib/nav'

const MORE = [
  { label: 'Partners', href: '/partners' },
  { label: "Video's", href: '/videos' },
  { label: 'Kennisbank', href: '/kennisbank' },
  { label: 'Support', href: '/support' },
  { label: 'Contact', href: '/contact' },
]

export function SiteFooter() {
  return (
    <footer className="bg-foreground text-background" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Footer
      </h2>
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-3 md:px-8">
        <div className="flex flex-col gap-4">
          <p className="font-heading text-2xl font-bold text-balance">Online voor bouw en techniek.</p>
          <p className="max-w-sm text-sm leading-relaxed text-background/70">
            Probouws levert Robaws: gebruiksvriendelijke, moderne en flexibele bedrijfssoftware voor de bouw en techniek.
          </p>
        </div>
        <nav aria-label="Product" className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-accent">Product</p>
          {MAIN_NAV.map((i) => (
            <Link key={i.href} href={i.href} className="text-sm text-background/80 hover:text-background">
              {i.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Meer" className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-accent">Meer</p>
          {MORE.map((i) => (
            <Link key={i.href} href={i.href} className="text-sm text-background/80 hover:text-background">
              {i.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-background/10">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-background/60 md:px-8">
          {'© '}
          {new Date().getFullYear()} Probouws. Alle rechten voorbehouden.
        </p>
      </div>
    </footer>
  )
}
