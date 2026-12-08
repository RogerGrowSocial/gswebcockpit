import type { Metadata } from 'next'
import Link from 'next/link'
import { getCockpit } from '@/lib/cockpit'
import { CockpitNav, GsNav } from '@/components/cockpit/cockpit-nav'
import { SiteSwitcher } from '@/components/cockpit/site-switcher'
import { logout } from '@/app/login/actions'

export const metadata: Metadata = {
  title: 'GS Cockpit | GrowSocial',
  robots: { index: false, follow: false },
}

export default async function CockpitLayout({ children }: { children: React.ReactNode }) {
  const { profile, user, website, websites, isSuperAdmin } = await getCockpit()
  return (
    <div className="flex min-h-screen flex-col bg-muted md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-border bg-foreground p-5 text-background md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto md:border-b-0">
        <Link href="/cockpit" className="flex items-center gap-2.5">
          <span aria-hidden className="flex size-8 items-center justify-center rounded-md bg-primary font-heading text-sm font-bold text-primary-foreground">GS</span>
          <span className="flex flex-col leading-tight">
            <span className="font-heading text-base font-bold">GS Cockpit</span>
            <span className="text-xs text-background/60">{isSuperAdmin ? 'GrowSocial beheer' : 'Websitebeheer'}</span>
          </span>
        </Link>

        <GsNav />

        {website && (
          <div className="flex flex-col gap-3 border-t border-background/10 pt-5">
            <SiteSwitcher websites={websites.map((w) => ({ slug: w.slug, name: w.name }))} activeSlug={website.slug} />
            <CockpitNav />
          </div>
        )}

        <div className="mt-auto flex flex-col gap-3 border-t border-background/10 pt-4">
          <p className="truncate text-xs text-background/70">{profile?.full_name || user.email}</p>
          <div className="flex gap-3 text-xs">
            <Link href="/" className="text-background/70 hover:text-background">Bekijk site</Link>
            <form action={logout}>
              <button type="submit" className="text-background/70 hover:text-background">Uitloggen</button>
            </form>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-5 md:p-8">{children}</div>
    </div>
  )
}
