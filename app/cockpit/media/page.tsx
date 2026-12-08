import { FileText, Film } from 'lucide-react'
import { can, requirePermission } from '@/lib/cockpit'
import { PageHeader, fieldClass, formatDate } from '@/components/cockpit/ui'
import { MediaUploader } from '@/components/cockpit/media-uploader'
import { deleteMedia, updateMediaAlt } from './actions'

export const dynamic = 'force-dynamic'

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} kB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}

export default async function MediaPage() {
  const { supabase, website } = await requirePermission('media.view')
  const [{ data: assets }, canUpload, canDelete] = await Promise.all([
    supabase
      .from('media_assets')
      .select('id, bucket, storage_path, file_name, mime_type, size_bytes, alt_text, created_at')
      .eq('website_id', website.id)
      .eq('bucket', 'website-media')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(200),
    can('media.upload'),
    can('media.delete'),
  ])

  const items = (assets ?? []).map((a) => ({
    ...a,
    url: supabase.storage.from(a.bucket).getPublicUrl(a.storage_path).data.publicUrl,
  }))

  return (
    <>
      <PageHeader title="Media" description={`${items.length} bestanden in de mediabibliotheek`} />
      {canUpload && <div className="mb-6"><MediaUploader /></div>}
      {items.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Nog geen bestanden. Upload een afbeelding om te beginnen.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex aspect-[4/3] items-center justify-center bg-muted">
                {item.mime_type.startsWith('image/') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt={item.alt_text ?? ''} loading="lazy" className="h-full w-full object-cover" />
                ) : item.mime_type.startsWith('video/') ? (
                  <Film className="size-8 text-muted-foreground" aria-hidden />
                ) : (
                  <FileText className="size-8 text-muted-foreground" aria-hidden />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex flex-col gap-0.5">
                  <p className="truncate text-sm font-medium text-foreground" title={item.file_name}>{item.file_name}</p>
                  <p className="text-xs text-muted-foreground">{formatSize(item.size_bytes)}, {formatDate(item.created_at)}</p>
                </div>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground">Link</span>
                  <input readOnly value={item.url} className={`${fieldClass} h-9 text-xs`} />
                </label>
                {canUpload && item.mime_type.startsWith('image/') && (
                  <form action={updateMediaAlt} className="flex gap-2">
                    <input type="hidden" name="id" value={item.id} />
                    <label htmlFor={`alt-${item.id}`} className="sr-only">Alt-tekst</label>
                    <input id={`alt-${item.id}`} name="alt_text" defaultValue={item.alt_text ?? ''} maxLength={300} placeholder="Alt-tekst" className={`${fieldClass} h-9`} />
                    <button type="submit" className="h-9 shrink-0 rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted">Bewaar</button>
                  </form>
                )}
                {canDelete && (
                  <form action={deleteMedia} className="mt-auto">
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" className="text-sm text-destructive hover:underline">Verwijderen</button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
