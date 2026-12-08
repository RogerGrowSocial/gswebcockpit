'use client'

import { useActionState } from 'react'
import { savePage, type ActionState } from '@/app/cockpit/actions'
import type { Section } from '@/lib/site'
import { Panel, buttonClass, fieldClass } from '@/components/cockpit/ui'

type Props = {
  page: { id: string; title: string; status: string }
  sections: Section[]
  seo: { meta_title: string | null; meta_description: string | null; robots: string; og_image_path: string | null } | null
  mediaUrls: string[]
  canEdit: boolean
  canPublish: boolean
  canSeo: boolean
}

const textareaClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'

const BLOCK_LABELS: Record<string, string> = {
  paragraph: 'Alinea',
  heading: 'Tussenkop',
  quote: 'Citaat',
  list: 'Lijst (één item per regel)',
  image: 'Alt tekst afbeelding',
}

export function PageEditor({ page, sections, seo, mediaUrls, canEdit, canPublish, canSeo }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(savePage, {})
  const disabled = !canEdit

  return (
    <form action={action} className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <input type="hidden" name="page_id" value={page.id} />
      <fieldset disabled={disabled} className="flex min-w-0 flex-1 flex-col gap-4">
        <legend className="sr-only">Inhoud</legend>
        <Panel>
          <label htmlFor="title" className="text-sm font-medium">Paginatitel</label>
          <input id="title" name="title" defaultValue={page.title} required maxLength={300} className={`${fieldClass} mt-2`} />
        </Panel>
        {sections.map((section, si) => (
          <Panel key={section.id}>
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Sectie {si + 1}</p>
            <label htmlFor={`h-${section.id}`} className="text-sm font-medium">Kop</label>
            <input
              id={`h-${section.id}`}
              name={`s.${section.id}.heading`}
              defaultValue={section.content.heading ?? ''}
              className={`${fieldClass} mt-2`}
            />
            <div className="mt-4 flex flex-col gap-4">
              {section.content.blocks?.map((block, bi) => {
                const fieldId = `b-${section.id}-${bi}`
                const value = block.type === 'list' ? block.items.join('\n') : block.type === 'image' ? block.alt : block.text
                return (
                  <div key={fieldId} className="flex flex-col gap-2">
                    <label htmlFor={fieldId} className="text-sm font-medium text-muted-foreground">{BLOCK_LABELS[block.type]}</label>
                    {block.type === 'image' && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={block.src} alt="" className="max-h-40 w-auto self-start rounded border border-border" />
                    )}
                    <textarea
                      id={fieldId}
                      name={`s.${section.id}.b.${bi}`}
                      defaultValue={value}
                      rows={block.type === 'paragraph' ? 4 : block.type === 'list' ? 5 : 2}
                      className={textareaClass}
                    />
                  </div>
                )
              })}
            </div>
          </Panel>
        ))}
      </fieldset>

      <aside className="flex w-full flex-col gap-4 lg:sticky lg:top-8 lg:w-80">
        <Panel>
          <label htmlFor="status" className="text-sm font-medium">Status</label>
          <select id="status" name="status" defaultValue={page.status} disabled={disabled} className={`${fieldClass} mt-2`}>
            <option value="draft">Concept</option>
            <option value="in_review">Ter review</option>
            <option value="published" disabled={!canPublish && page.status !== 'published'}>Gepubliceerd</option>
            <option value="archived" disabled={!canPublish && page.status === 'published'}>Gearchiveerd</option>
          </select>
          {!canPublish && <p className="mt-2 text-xs text-muted-foreground">Je kunt niet zelf publiceren.</p>}
        </Panel>
        <Panel>
          <fieldset disabled={!canSeo} className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-semibold">SEO</legend>
            <label htmlFor="meta_title" className="text-sm font-medium">Meta titel</label>
            <input id="meta_title" name="meta_title" defaultValue={seo?.meta_title ?? ''} maxLength={200} className={fieldClass} />
            <label htmlFor="meta_description" className="text-sm font-medium">Meta omschrijving</label>
            <textarea id="meta_description" name="meta_description" defaultValue={seo?.meta_description ?? ''} maxLength={400} rows={4} className={textareaClass} />
            <label htmlFor="og_image_path" className="text-sm font-medium">Omslagafbeelding</label>
            <input
              id="og_image_path"
              name="og_image_path"
              type="url"
              list="media-library"
              defaultValue={seo?.og_image_path ?? ''}
              placeholder="Plak een link uit Media"
              className={fieldClass}
            />
            <datalist id="media-library">
              {mediaUrls.map((url) => <option key={url} value={url} />)}
            </datalist>
            {seo?.og_image_path && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={seo.og_image_path} alt="" className="aspect-[16/9] w-full rounded-md object-cover" />
            )}
            <label htmlFor="robots" className="text-sm font-medium">Indexering</label>
            <select id="robots" name="robots" defaultValue={seo?.robots ?? 'index,follow'} className={fieldClass}>
              <option value="index,follow">Indexeren</option>
              <option value="noindex,follow">Niet indexeren</option>
              <option value="noindex,nofollow">Niet indexeren, links niet volgen</option>
            </select>
          </fieldset>
        </Panel>
        {canEdit && (
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? 'Opslaan...' : 'Wijzigingen opslaan'}
          </button>
        )}
        <p aria-live="polite" className="text-sm">
          {state.ok && <span className="text-primary">Opgeslagen.</span>}
          {state.error && <span className="text-destructive">{state.error}</span>}
        </p>
      </aside>
    </form>
  )
}
