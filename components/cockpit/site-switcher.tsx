'use client'

import { useRef } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronsUpDown } from 'lucide-react'
import { switchWebsite } from '@/app/cockpit/websites/actions'

export function SiteSwitcher({ websites, activeSlug }: { websites: { slug: string; name: string }[]; activeSlug: string | null }) {
  const formRef = useRef<HTMLFormElement>(null)
  const pathname = usePathname()
  if (websites.length === 0) return null

  return (
    <form ref={formRef} action={switchWebsite} className="flex flex-col gap-1.5">
      <label htmlFor="site-switcher" className="text-xs font-medium uppercase tracking-wide text-background/50">
        Actieve website
      </label>
      <div className="relative">
        <select
          id="site-switcher"
          name="slug"
          defaultValue={activeSlug ?? undefined}
          onChange={() => formRef.current?.requestSubmit()}
          className="h-10 w-full appearance-none rounded-md border border-background/15 bg-background/5 pl-3 pr-9 text-sm font-medium text-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {websites.map((w) => (
            <option key={w.slug} value={w.slug} className="text-foreground">{w.name}</option>
          ))}
        </select>
        <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-background/60" aria-hidden />
      </div>
      <input type="hidden" name="next" value={pathname === '/cockpit' ? '/cockpit/website' : pathname} />
      <noscript>
        <button type="submit" className="text-xs text-background/70 underline">Wisselen</button>
      </noscript>
    </form>
  )
}
