import { cn } from '@/lib/utils'

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-bold text-foreground text-balance">{title}</h1>
        {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {children}
    </header>
  )
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('rounded-lg border border-border bg-card p-5 text-card-foreground', className)}>{children}</div>
}

const TONES: Record<string, string> = {
  published: 'bg-primary/15 text-primary',
  handled: 'bg-primary/15 text-primary',
  migrated: 'bg-primary/15 text-primary',
  verified: 'bg-primary/15 text-primary',
  new: 'bg-accent/25 text-foreground',
  draft: 'bg-muted text-muted-foreground',
  in_review: 'bg-accent/25 text-foreground',
  in_progress: 'bg-accent/25 text-foreground',
  spam: 'bg-destructive/15 text-destructive',
  blocked: 'bg-destructive/15 text-destructive',
  failed: 'bg-destructive/15 text-destructive',
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Concept',
  in_review: 'Ter review',
  scheduled: 'Ingepland',
  published: 'Gepubliceerd',
  archived: 'Gearchiveerd',
  new: 'Nieuw',
  in_progress: 'In behandeling',
  handled: 'Afgehandeld',
  spam: 'Spam',
  migrated: 'Gemigreerd',
  verified: 'Geverifieerd',
  redirected: 'Doorverwezen',
  excluded: 'Uitgesloten',
  blocked: 'Geblokkeerd',
  discovered: 'Ontdekt',
  inventoried: 'Geïnventariseerd',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[status] ?? 'bg-muted text-muted-foreground')}>
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

export const fieldClass =
  'h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'
export const buttonClass =
  'inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60'

export function formatDate(value: string | null) {
  if (!value) return ''
  return new Intl.DateTimeFormat('nl-NL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date(value))
}
