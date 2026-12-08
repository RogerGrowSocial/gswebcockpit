import Link from 'next/link'
import { Phone } from 'lucide-react'
import { CONTACT } from '@/lib/nav'
import { BrochureButton } from './brochure-dialog'
import { DesktopNav } from './desktop-nav'
import { MobileNav } from './mobile-nav'

export function SiteHeader() {
  return (
    <>
      <div className="bg-foreground text-background">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-5 text-xs md:px-8">
          <a href={CONTACT.phoneHref} className="flex items-center gap-1.5 text-background/80 hover:text-background">
            <Phone className="size-3.5" aria-hidden />
            {CONTACT.phone}
          </a>
          <nav aria-label="Snelkoppelingen" className="flex items-center gap-5">
            <BrochureButton placement="header" className="font-medium text-background/80 hover:text-background" />
            <a href={CONTACT.loginHref} className="font-medium text-background/80 hover:text-background">
              Login
            </a>
            <Link href="/support" className="font-medium text-background/80 hover:text-background">
              Support
            </Link>
          </nav>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="relative mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
          <Link href="/" className="shrink-0" aria-label="Probouws, naar de homepage">
            <img src="/images/probouws-logo.svg" alt="Probouws" className="h-8 w-auto md:h-9" />
          </Link>
          <DesktopNav />
          <div className="flex items-center gap-3">
            <Link
              href={CONTACT.demoHref}
              className="hidden rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
            >
              Gratis demo
            </Link>
            <MobileNav />
          </div>
        </div>
      </header>
    </>
  )
}
