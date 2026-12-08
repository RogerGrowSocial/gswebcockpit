'use client'

import { useActionState, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { Download, X } from 'lucide-react'
import { requestBrochure, type BrochureState } from '@/app/actions/brochure'
import { BROCHURE_SECTORS } from '@/lib/form-options'

const inputClass =
  'h-11 rounded-md border border-input bg-background px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function BrochureButton({
  placement,
  className,
  label = 'Brochure downloaden',
}: {
  placement: 'header' | 'footer' | 'content'
  className?: string
  label?: string
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  const [state, action, pending] = useActionState<BrochureState, FormData>(requestBrochure, {})

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className={className}>
        {label}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={`brochure-title-${placement}`}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-full max-w-lg rounded-lg border border-border bg-background p-0 text-foreground shadow-xl backdrop:bg-foreground/60"
      >
        <div className="flex flex-col gap-5 p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h2 id={`brochure-title-${placement}`} className="font-heading text-2xl font-bold leading-tight text-balance">
                Ontdek wat Robaws voor jouw bedrijf kan betekenen
              </h2>
              <p className="leading-relaxed text-muted-foreground">Kies je branche en vraag de gratis brochure aan.</p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-5" aria-hidden />
              <span className="sr-only">Sluiten</span>
            </button>
          </div>

          {state.ok ? (
            <div role="status" className="flex flex-col gap-4 rounded-lg border border-primary/30 p-5">
              <p className="leading-relaxed">{state.message}</p>
              {state.downloadUrl && (
                <a
                  href={state.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Download className="size-4" aria-hidden />
                  Download de brochure
                </a>
              )}
            </div>
          ) : (
            <form action={action} className="flex flex-col gap-4" noValidate>
              <input type="hidden" name="page_path" value={pathname} />
              <input type="hidden" name="placement" value={placement} />
              <div aria-hidden className="hidden">
                <label htmlFor={`brochure-website-${placement}`}>Laat dit veld leeg</label>
                <input id={`brochure-website-${placement}`} name="website" tabIndex={-1} autoComplete="off" />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={`brochure-sector-${placement}`} className="text-sm font-medium">Welke brochure wil je ontvangen? *</label>
                <select id={`brochure-sector-${placement}`} name="sector" required defaultValue="" className={inputClass}>
                  <option value="" disabled>Kies je branche</option>
                  {BROCHURE_SECTORS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={`brochure-email-${placement}`} className="text-sm font-medium">E-mailadres *</label>
                <input id={`brochure-email-${placement}`} name="email" type="email" required autoComplete="email" className={inputClass} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor={`brochure-company-${placement}`} className="text-sm font-medium">Bedrijfsnaam</label>
                  <input id={`brochure-company-${placement}`} name="company" autoComplete="organization" className={inputClass} />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor={`brochure-phone-${placement}`} className="text-sm font-medium">Telefoonnummer</label>
                  <input id={`brochure-phone-${placement}`} name="phone" type="tel" autoComplete="tel" className={inputClass} />
                </div>
              </div>
              <label className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                <input type="checkbox" name="newsletter_opt_in" className="mt-1 size-4 accent-primary" />
                Ik ontvang graag aanvullende informatie over Robaws per e-mail.
              </label>
              <label className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                <input type="checkbox" name="callback_requested" className="mt-1 size-4 accent-primary" />
                Ik wil graag teruggebeld worden.
              </label>
              <p className="text-xs leading-relaxed text-muted-foreground">
                We gebruiken je gegevens om de aangevraagde brochure te leveren. Commerciële opvolging is optioneel. Lees onze{' '}
                <a href="/privacyverklaring" className="underline hover:text-foreground">privacyverklaring</a>.
              </p>
              {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
              <button
                type="submit"
                disabled={pending}
                className="h-12 rounded-md bg-primary font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {pending ? 'Bezig met versturen' : 'Brochure aanvragen'}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  )
}
