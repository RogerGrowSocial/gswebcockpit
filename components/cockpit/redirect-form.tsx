'use client'

import { useActionState } from 'react'
import { createRedirect, type ActionState } from '@/app/cockpit/actions'
import { Panel, buttonClass, fieldClass } from '@/components/cockpit/ui'

export function RedirectForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createRedirect, {})
  return (
    <Panel>
      <form action={action} className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex flex-1 flex-col gap-2">
          <label htmlFor="source_path" className="text-sm font-medium">Van (oud pad)</label>
          <input id="source_path" name="source_path" required placeholder="/oude-pagina" className={fieldClass} />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <label htmlFor="destination" className="text-sm font-medium">Naar</label>
          <input id="destination" name="destination" required placeholder="/nieuwe-pagina" className={fieldClass} />
        </div>
        <div className="flex flex-col gap-2 md:w-28">
          <label htmlFor="status_code" className="text-sm font-medium">Code</label>
          <select id="status_code" name="status_code" defaultValue="301" className={fieldClass}>
            {[301, 302, 307, 308, 410].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button type="submit" disabled={pending} className={buttonClass}>{pending ? 'Bezig...' : 'Toevoegen'}</button>
      </form>
      <p aria-live="polite" className="mt-2 text-sm">
        {state.ok && <span className="text-primary">Redirect toegevoegd.</span>}
        {state.error && <span className="text-destructive">{state.error}</span>}
      </p>
    </Panel>
  )
}
