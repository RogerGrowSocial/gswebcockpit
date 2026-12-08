import { Plus } from 'lucide-react'
import { ADD_SITE_URL } from '@/lib/sites'

export function AddTile() {
  return (
    <a
      href={ADD_SITE_URL}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border p-6 text-center text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:border-primary focus-visible:outline-none"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-card shadow-sm">
        <Plus className="size-6" aria-hidden />
      </span>
      <span className="font-heading text-base font-bold">Website of webshop toevoegen</span>
      <span className="max-w-56 text-pretty text-sm leading-relaxed">Voeg een regel toe aan lib/sites.ts in de repository.</span>
    </a>
  )
}
