'use server'

import { createHash, randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requirePermission } from '@/lib/cockpit'
import type { ActionState } from '@/app/cockpit/actions'

const BUCKET = 'website-media'
const MAX_FILES = 10
const MAX_BYTES = 20 * 1024 * 1024
// SVG is deliberately excluded: it can carry scripts and is served from a public bucket.
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'application/pdf'])

function safeFileName(name: string) {
  const dot = name.lastIndexOf('.')
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) : ''
  return `${base || 'bestand'}${ext ? `.${ext}` : ''}`
}

export async function uploadMedia(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const files = formData.getAll('files').filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length === 0) return { error: 'Kies minimaal één bestand.' }
  if (files.length > MAX_FILES) return { error: `Upload maximaal ${MAX_FILES} bestanden tegelijk.` }
  for (const file of files) {
    if (!ALLOWED.has(file.type)) return { error: `${file.name}: dit bestandstype is niet toegestaan.` }
    if (file.size > MAX_BYTES) return { error: `${file.name} is groter dan 20 MB.` }
  }

  const { supabase, website, user } = await requirePermission('media.upload')
  const now = new Date()
  const folder = `${website.id}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`

  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer())
    const checksum = createHash('sha256').update(buffer).digest('hex')
    const { data: existing } = await supabase
      .from('media_assets')
      .select('id')
      .eq('website_id', website.id)
      .eq('checksum', checksum)
      .is('deleted_at', null)
      .maybeSingle()
    if (existing) continue

    const storagePath = `${folder}/${randomUUID().slice(0, 8)}-${safeFileName(file.name)}`
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(storagePath, buffer, { contentType: file.type, upsert: false })
    if (uploadError) return { error: `Uploaden van ${file.name} is mislukt.` }

    const { error: insertError } = await supabase.from('media_assets').insert({
      website_id: website.id,
      bucket: BUCKET,
      storage_path: storagePath,
      file_name: file.name.slice(0, 255),
      mime_type: file.type,
      size_bytes: file.size,
      checksum,
      uploaded_by: user.id,
    })
    if (insertError) {
      await supabase.storage.from(BUCKET).remove([storagePath])
      return { error: `Opslaan van ${file.name} is mislukt.` }
    }
  }

  revalidatePath('/cockpit/media')
  return { ok: true }
}

const altSchema = z.object({ id: z.string().uuid(), alt_text: z.string().trim().max(300) })

export async function updateMediaAlt(formData: FormData) {
  const parsed = altSchema.safeParse({ id: formData.get('id'), alt_text: formData.get('alt_text') ?? '' })
  if (!parsed.success) return
  const { supabase, website } = await requirePermission('media.upload')
  await supabase
    .from('media_assets')
    .update({ alt_text: parsed.data.alt_text || null })
    .eq('id', parsed.data.id)
    .eq('website_id', website.id)
  revalidatePath('/cockpit/media')
}

export async function deleteMedia(formData: FormData) {
  const id = z.string().uuid().safeParse(formData.get('id'))
  if (!id.success) return
  const { supabase, website } = await requirePermission('media.delete')
  const { data: asset } = await supabase
    .from('media_assets')
    .select('id, bucket, storage_path')
    .eq('id', id.data)
    .eq('website_id', website.id)
    .is('deleted_at', null)
    .maybeSingle()
  if (!asset) return
  const { error } = await supabase.storage.from(asset.bucket).remove([asset.storage_path])
  if (error) return
  await supabase.from('media_assets').update({ deleted_at: new Date().toISOString() }).eq('id', asset.id).eq('website_id', website.id)
  revalidatePath('/cockpit/media')
}
