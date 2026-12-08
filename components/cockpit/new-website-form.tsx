'use client'

import { useActionState, useState } from 'react'
import { createWebsite } from '@/app/cockpit/websites/actions'
import type { ActionState } from '@/app/cockpit/actions'
import { buttonClass, fieldClass } from '@/components/cockpit/ui'

const labelClass = 'text-sm font-medium text-foreground'

export function NewWebsiteForm({ organizations }: { organizations: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createWebsite, {})
  const [orgId, setOrgId] = useState('')

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className={labelClass}>Naam website</label>
        <input id="name" name="name" required maxLength={80} placeholder="Bijvoorbeeld Bakker Installatietechniek" className={fieldClass} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="slug" className={labelClass}>Slug (optioneel)</label>
          <input id="slug" name="slug" maxLength={60} placeholder="bakker" className={fieldClass} aria-describedby="slug-hint" />
          <p id="slug-hint" className="text-xs text-muted-foreground">Wordt anders afgeleid van de naam.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="domain" className={labelClass}>Domein (optioneel)</label>
          <input id="domain" name="domain" maxLength={253} placeholder="klant.nl" className={fieldClass} inputMode="url" autoCapitalize="none" />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="organizationId" className={labelClass}>Klant</label>
          <select id="organizationId" name="organizationId" value={orgId} onChange={(e) => setOrgId(e.target.value)} className={fieldClass}>
            <option value="">Nieuwe klant aanmaken</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
        {!orgId && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="organizationName" className={labelClass}>Naam nieuwe klant</label>
            <input id="organizationName" name="organizationName" maxLength={80} placeholder="Gelijk aan websitenaam" className={fieldClass} />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5 sm:w-1/2">
        <label htmlFor="status" className={labelClass}>Status</label>
        <select id="status" name="status" defaultValue="development" className={fieldClass}>
          <option value="development">In ontwikkeling</option>
          <option value="staging">Staging</option>
          <option value="live">Live</option>
          <option value="paused">Gepauzeerd</option>
        </select>
      </div>

      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}

      <div>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? 'Bezig met aanmaken' : 'Website aanmaken'}
        </button>
      </div>
    </form>
  )
}
