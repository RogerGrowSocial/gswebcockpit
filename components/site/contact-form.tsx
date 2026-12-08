'use client'

import { useActionState } from 'react'
import { submitContact, type ContactState } from '@/app/actions/contact'
import { COMPANY_SIZES } from '@/lib/form-options'

const inputClass =
  'h-11 rounded-md border border-input bg-background px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function ContactForm({ pagePath }: { pagePath: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(submitContact, {})

  if (state.ok) {
    return (
      <div role="status" className="rounded-lg border border-primary/30 bg-background p-6">
        <p className="font-heading text-xl font-bold text-foreground">Verzonden</p>
        <p className="mt-2 leading-relaxed text-muted-foreground">{state.message}</p>
      </div>
    )
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="page_path" value={pagePath} />
      <div aria-hidden className="hidden">
        <label htmlFor="website">Laat dit veld leeg</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium text-foreground">Naam *</label>
          <input id="name" name="name" required autoComplete="name" className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="company" className="text-sm font-medium text-foreground">Bedrijf</label>
          <input id="company" name="company" autoComplete="organization" className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-sm font-medium text-foreground">E-mailadres *</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="phone" className="text-sm font-medium text-foreground">Telefoonnummer</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="company_size" className="text-sm font-medium text-foreground">Bedrijfsgrootte</label>
          <select id="company_size" name="company_size" defaultValue="" className={inputClass}>
            <option value="" disabled>Aantal medewerkers</option>
            {COMPANY_SIZES.map((s) => (
              <option key={s} value={s}>{s} medewerkers</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="current_software" className="text-sm font-medium text-foreground">Welke software gebruiken jullie momenteel?</label>
          <input id="current_software" name="current_software" placeholder="Bijvoorbeeld Excel of Snelstart" className={inputClass} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="message" className="text-sm font-medium text-foreground">Bericht</label>
        <textarea
          id="message"
          name="message"
          rows={4}
          className="rounded-md border border-input bg-background px-3 py-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <label className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
        <input type="checkbox" name="consent" required className="mt-1 size-4 accent-primary" />
        Ik geef Probouws toestemming om mijn gegevens te gebruiken om contact met mij op te nemen.
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-md bg-primary font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? 'Bezig met versturen' : 'Verstuur aanvraag'}
      </button>
    </form>
  )
}
