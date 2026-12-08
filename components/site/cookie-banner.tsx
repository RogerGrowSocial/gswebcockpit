'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

const CONSENT_COOKIE = 'pb_cookie_consent'

function readConsent() {
  return document.cookie.split('; ').find((c) => c.startsWith(`${CONSENT_COOKIE}=`))?.split('=')[1]
}

export function CookieBanner() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (window.location.pathname.startsWith('/cockpit')) return
    setOpen(!readConsent())
  }, [])

  function choose(value: 'all' | 'necessary') {
    document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`
    window.dispatchEvent(new CustomEvent('cookie-consent', { detail: value }))
    setOpen(false)
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookievoorkeuren"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-2xl flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl sm:flex-row sm:items-center"
    >
      <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
        Wij gebruiken cookies om de website goed te laten werken en om het gebruik te meten. Lees meer in onze{' '}
        <Link href="/privacy-statement" className="font-medium text-foreground underline underline-offset-2">
          privacyverklaring
        </Link>
        .
      </p>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => choose('necessary')}
          className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
        >
          Alleen noodzakelijk
        </button>
        <button
          type="button"
          onClick={() => choose('all')}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          Accepteren
        </button>
      </div>
    </div>
  )
}
