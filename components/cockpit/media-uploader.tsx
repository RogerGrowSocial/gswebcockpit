'use client'

import { useActionState, useEffect, useRef } from 'react'
import { Upload } from 'lucide-react'
import { uploadMedia } from '@/app/cockpit/media/actions'
import type { ActionState } from '@/app/cockpit/actions'
import { buttonClass } from '@/components/cockpit/ui'

export function MediaUploader() {
  const [state, action, pending] = useActionState<ActionState, FormData>(uploadMedia, {})
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok) formRef.current?.reset()
  }, [state])

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-card p-5 sm:flex-row sm:items-center">
      <label htmlFor="files" className="flex flex-1 flex-col gap-1">
        <span className="text-sm font-medium text-foreground">Bestanden uploaden</span>
        <span className="text-xs text-muted-foreground">JPG, PNG, WebP, AVIF, GIF, MP4, WebM of PDF. Maximaal 10 bestanden van 20 MB.</span>
        <input
          id="files"
          name="files"
          type="file"
          multiple
          required
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,application/pdf"
          className="mt-2 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground"
        />
      </label>
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <button type="submit" disabled={pending} className={`${buttonClass} gap-2`}>
          <Upload className="size-4" aria-hidden />
          {pending ? 'Uploaden...' : 'Uploaden'}
        </button>
        <p aria-live="polite" className="text-sm">
          {state.ok && <span className="text-primary">Geüpload.</span>}
          {state.error && <span className="text-destructive">{state.error}</span>}
        </p>
      </div>
    </form>
  )
}
