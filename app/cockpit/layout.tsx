import type { Metadata } from 'next'
import Link from 'next/link'
import { getCockpit } from '@/lib/cockpit'
import { CockpitNav } from '@/components/cockpit/cockpit-nav'
import { logout } from '@/app/login/actions'

export const metadata: Metadata = {
  title: 'Website Cockpit | GrowSocial',
  robots: { index: false, follow: false },
}

export default async function CockpitLayout({ children }: { children: React.ReactNode }) {
  const { profile, user, website } = await getCockpit()
  return (
    <div className="flex min-h-screen flex-col bg-muted md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-border bg-foreground p-5 text-background md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0">
        <div className="flex flex-col gap-1">
          <Link href="/cockpit" className="font-heading text-lg font-bold">
            Website Cockpit
          </Link>
          <p className="text-xs text-background/60">{website?.name ?? 'Geen website toegang'}</p>
        </div>
        <CockpitNav />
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
