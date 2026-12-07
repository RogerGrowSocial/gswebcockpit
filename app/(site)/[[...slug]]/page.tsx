import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { ARCHIVES, findRedirect, getArchive, getPublishedPage, getWebsite, normalizePath, siteIsIndexable } from '@/lib/site'
import { SectionRenderer } from '@/components/site/section-renderer'
import { ArchiveList } from '@/components/site/archive-list'
import { ContactSection } from '@/components/site/contact-section'

type Props = { params: Promise<{ slug?: string[] }> }

export const revalidate = 300

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const path = normalizePath(slug)
  const site = await getWebsite()
  const indexable = siteIsIndexable(site?.status)
  const archive = ARCHIVES[path]
  const data = await getPublishedPage(path)

  if (!data) {
    if (archive) return { title: `${archive.title} | Probouws`, description: archive.intro, robots: indexable ? undefined : { index: false, follow: false } }
    return { title: 'Pagina niet gevonden | Probouws' }
  }
  const { seo, page } = data
  const robots = seo?.robots ?? 'index,follow'
  return {
    title: seo?.meta_title || `${page.title} | Probouws`,
    description: seo?.meta_description ?? undefined,
    alternates: { canonical: path },
    robots: indexable ? robots : { index: false, follow: false },
    openGraph: {
      title: seo?.meta_title || page.title,
      description: seo?.meta_description ?? undefined,
      images: seo?.og_image_path ? [seo.og_image_path] : undefined,
      locale: 'nl_NL',
      type: page.page_type === 'news' ? 'article' : 'website',
    },
  }
}

export default async function SitePage({ params }: Props) {
  const { slug } = await params
  const path = normalizePath(slug)
  const data = await getPublishedPage(path)

  if (!data) {
    const archive = ARCHIVES[path]
    if (archive) {
      const items = await getArchive(archive.pageType)
      return (
        <>
          <ArchiveList title={archive.title} intro={archive.intro} items={items} />
          <ContactSection pagePath={path} />
        </>
      )
    }
    if (path === '/contact') return <ContactSection pagePath={path} standalone />
    const target = await findRedirect(path)
    if (target) {
      if (target.status_code === 302 || target.status_code === 307) redirect(target.destination)
      permanentRedirect(target.destination)
    }
    notFound()
  }

  const { page, sections, seo } = data
  const isHome = page.page_type === 'home'
  const showForm = isHome || path === '/contact' || path.includes('demo') || page.page_type === 'solution'

  return (
    <>
      {seo?.structured_data?.length ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(seo.structured_data).replace(/</g, '\\u003c') }}
        />
      ) : null}
      {sections.length ? (
        <SectionRenderer sections={sections} isHome={isHome} />
      ) : (
        <section className="mx-auto max-w-3xl px-5 py-20 md:px-8">
          <h1 className="font-heading text-4xl font-extrabold text-foreground text-balance">{page.title}</h1>
        </section>
      )}
      {showForm && <ContactSection pagePath={path} />}
    </>
  )
}
