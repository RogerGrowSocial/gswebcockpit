import { ArrowUpRight, GitBranch } from 'lucide-react'
import type { Site, SiteStatus } from '@/lib/sites'

const STATUS_LABEL: Record<SiteStatus, string> = {
  live: 'Live',
  ontwikkeling: 'In ontwikkeling',
  gepland: 'Gepland',
}

function screenshotFor(url: string) {
  return `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&embed=screenshot.url&viewport.width=1280&viewport.height=800`
}

export function SiteTile({ site }: { site: Site }) {
  const shotUrl = site.previewUrl ?? site.url
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-lg hover:shadow-foreground/5">
      <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-background">
        {shotUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={screenshotFor(shotUrl)}
            alt={`Voorbeeld van ${site.name}`}
            loading="lazy"
            className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <span className="font-heading text-5xl font-extrabold tracking-tight text-foreground/15">{site.name}</span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-sm">
          {site.type === 'webshop' ? 'Webshop' : 'Website'}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-heading text-lg font-bold leading-tight">{site.name}</h2>
          <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
            <span
              aria-hidden
              className={`size-2 rounded-full ${site.status === 'live' ? 'bg-primary' : site.status === 'ontwikkeling' ? 'bg-foreground' : 'bg-border'}`}
            />
            {STATUS_LABEL[site.status]}
          </span>
        </div>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{site.description}</p>

        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 pt-2 text-sm font-medium">
          {site.url && (
            <a href={site.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary hover:underline">
              Bekijk site <ArrowUpRight className="size-4" aria-hidden />
            </a>
          )}
          {site.repo && (
            <a href={site.repo} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-foreground hover:underline">
              <GitBranch className="size-4" aria-hidden /> Code
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
