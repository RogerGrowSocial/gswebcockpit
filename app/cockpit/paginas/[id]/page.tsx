import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { can, requirePermission } from '@/lib/cockpit'
import type { Section } from '@/lib/site'
import { PageHeader, StatusBadge } from '@/components/cockpit/ui'
import { PageEditor } from '@/components/cockpit/page-editor'

export const dynamic = 'force-dynamic'

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.string().uuid().safeParse(id).success) notFound()
  const { supabase, website } = await requirePermission('content.view')

  const { data: page } = await supabase
    .from('pages')
    .select('id, path, title, page_type, status')
    .eq('id', id)
    .eq('website_id', website.id)
    .is('deleted_at', null)
    .maybeSingle()
  if (!page) notFound()

  const [{ data: sections }, { data: seo }, { data: media }, canEdit, canPublish, canSeo] = await Promise.all([
    supabase.from('page_sections').select('id, section_type, position, content').eq('page_id', page.id).order('position'),
    supabase.from('seo_settings').select('meta_title, meta_description, robots, og_image_path').eq('page_id', page.id).maybeSingle(),
    supabase
      .from('media_assets')
      .select('bucket, storage_path')
      .eq('website_id', website.id)
      .eq('bucket', 'website-media')
      .like('mime_type', 'image/%')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(100),
    can('content.edit'),
    can('content.publish'),
    can('seo.manage'),
  ])

  return (
    <>
      <Link href="/cockpit/paginas" className="mb-3 inline-block text-sm text-muted-foreground hover:text-foreground">
        Terug naar pagina&apos;s
      </Link>
      <PageHeader title={page.title} description={page.path}>
        <div className="flex items-center gap-3">
          <StatusBadge status={page.status} />
          {page.status === 'published' && (
            <Link href={page.path} target="_blank" className="text-sm text-primary">Bekijk live</Link>
          )}
        </div>
      </PageHeader>
      <PageEditor
        page={page}
        sections={(sections ?? []) as Section[]}
        seo={seo}
        mediaUrls={(media ?? []).map((m) => supabase.storage.from(m.bucket).getPublicUrl(m.storage_path).data.publicUrl)}
        canEdit={canEdit}
        canPublish={canPublish}
        canSeo={canSeo}
      />
    </>
  )
}
