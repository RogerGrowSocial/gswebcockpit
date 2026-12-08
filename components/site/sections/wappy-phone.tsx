import { MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Item } from './types'

const STATUSES = [
  { label: 'Actief', className: 'bg-primary/10 text-primary' },
  { label: 'Voltooid', className: 'bg-success/10 text-success' },
  { label: 'Gepland', className: 'bg-secondary text-muted-foreground' },
]

export function WappyPhone({ items }: { items: Item[] }) {
  return (
    <div className="flex justify-center">
      <div className="w-full max-w-xs rounded-[2.5rem] border-8 border-navy bg-navy shadow-2xl shadow-navy/20">
        <div className="flex flex-col gap-3 overflow-hidden rounded-[2rem] bg-secondary p-4 pb-8">
          <div aria-hidden className="mx-auto mb-2 h-5 w-24 rounded-full bg-navy" />
          <div className="flex items-center gap-3 px-1">
            <span aria-hidden className="flex size-9 items-center justify-center rounded-xl bg-primary font-heading text-lg font-bold text-primary-foreground">
              W
            </span>
            <div className="flex flex-col">
              <span className="font-heading font-bold text-foreground">Wappy</span>
              <span className="text-xs text-muted-foreground">Mijn projecten vandaag</span>
            </div>
          </div>
          <ul className="flex flex-col gap-3" aria-label="Voorbeeld van projecten in de Wappy-app">
            {items.slice(0, 3).map((item, i) => {
              const status = STATUSES[i % STATUSES.length]
              return (
                <li key={i} className="flex flex-col gap-2 rounded-2xl bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">Project #2025-00{i + 1}</span>
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', status.className)}>{status.label}</span>
                  </div>
                  <span className="font-heading font-bold text-foreground">{item.title}</span>
                  {item.text && (
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin aria-hidden className="size-3.5" />
                      {item.text.replace(/^Locatie:\s*/i, '')}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}
