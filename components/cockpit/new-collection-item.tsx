'use client'

import { useActionState } from 'react'
import { Plus } from 'lucide-react'
import { createCollectionItem, type ActionState, type CollectionKind } from '@/app/cockpit/actions'
import { buttonClass, fieldClass } from '@/components/cockpit/ui'

export function NewCollectionItem({ kind, noun }: { kind: CollectionKind; noun: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createCollectionItem, {})
  return (
    <form action={action} className="flex flex-col gap-2 sm:items-end">
      <input type="hidden" name="kind" value={kind} />
      <div className="flex gap-2">
        <label htmlFor="new-title" className="sr-only">Titel van nieuw {noun}</label>
        <input id="new-title" name="title" required maxLength={300} placeholder={`Titel nieuw ${noun}`} className={`${fieldClass} sm:w-72`} />
        <button type="submit" disabled={pending} className={`${buttonClass} shrink-0 gap-2`}>
          <Plus className="size-4" aria-hidden />
          Aanmaken
        </button>
      </div>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
    </form>
  )
}
