import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { ARCHIVES, findRedirect, getArchive, getNewsItems, getPublishedPage, getWebsite, normalizePath, siteIsIndexable, type Section } from '@/lib/site'
import { SectionRenderer } from '@/components/site/section-renderer'
import { ArchiveList } from '@/components/site/archive-list'
import { ContactSection } from '@/components/site/contact-section'
import { NewsArchive, NewsArticleHeader, RelatedNews } from '@/components/site/news'
import { ReferenceGrid } from '@/components/site/reference-grid'

type Props = { params: Promise<{ slug?: string[] }> }

function prepareNewsSections(sections: Section[], title: string, cover: string | null): Section[] {
  return sections
    .filter((s, i) => {
      const blocks = s.content.blocks ?? []
      const isLabelOnly = i === 0 && !s.content.heading && blocks.length === 1 && blocks[0].type === 'paragraph' && blocks[0].text.trim().toLowerCase() === 'nieuws'
      return !isLabelOnly
    })
    .map((s) => {
      const sameTitle = s.content.heading?.trim() === title.trim()
      const blocks = (s.content.blocks ?? []).filter((b) => !(b.type === 'image' && cover && b.src === cover))
      return { ...s, content: { ...s.content, heading: sameTitle ? null : s.content.heading, blocks } }
    })
}

function readingMinutes(sections: Section[]) {
  const words = sections
    .flatMap((s) => s.content.blocks ?? [])
    .map((b) => ('text' in b ? b.text : b.type === 'list' ? b.items.join(' ') : ''))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

export const revalidate = 300

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const path = normalizePath(slug)
  const site = await getWebsite()
  const indexable = siteIsIndexable(site?.status)
  const archive = ARCHIVES[path]
  const data = await getPublishedPage(path)

  if (!data) {
    if (archive) {
      return {
        title: `${archive.title} | Probouws`,
        description: archive.intro,
        alternates: { canonical: path },
        robots: indexable ? undefined : { index: false, follow: false },
      }
    }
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

const ENTRY_ALIASES: Record<string, string> = {
  '/functie': '/functies',
  '/integratie': '/integraties',
}

export default async function SitePage({ params }: Props) {
  const { slug } = await params
  const path = normalizePath(slug)

  const entryAlias = ENTRY_ALIASES[path]
  if (entryAlias) permanentRedirect(entryAlias)

  const data = await getPublishedPage(path)

  if (!data) {
    const featureSlug = path.match(/^\/functies\/([a-z0-9-]+)$/)?.[1]
    if (featureSlug && (await getPublishedPage(`/functie/${featureSlug}`))) {
      permanentRedirect(`/functie/${featureSlug}`)
    }
    const integrationSlug = path.match(/^\/integraties\/([a-z0-9-]+)$/)?.[1]
    if (integrationSlug && (await getPublishedPage(`/integratie/${integrationSlug}`))) {
      permanentRedirect(`/integratie/${integrationSlug}`)
    }
    const archive = ARCHIVES[path]
    if (archive?.pageType === 'news') {
      return (
        <>
          <NewsArchive title={archive.title} intro="Praktische artikelen over calculatie, planning, werkbonnen en facturatie voor bouw, installatie en infra." items={await getNewsItems()} />
          <ContactSection pagePath={path} />
        </>
      )
    }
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

  if (page.page_type === 'news') {
    const body = prepareNewsSections(sections, page.title, seo?.og_image_path ?? null)
    const related = (await getNewsItems(4)).filter((n) => n.id !== page.id).slice(0, 3)
    return (
      <article>
        {seo?.structured_data?.length ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(seo.structured_data).replace(/</g, '\\u003c') }}
          />
        ) : null}
        <NewsArticleHeader title={page.title} date={page.published_at} image={seo?.og_image_path ?? null} readingMinutes={readingMinutes(body)} />
        <div className={seo?.og_image_path ? 'pt-12' : undefined}>
          <SectionRenderer sections={body} isHome={false} />
        </div>
        <RelatedNews items={related} />
      </article>
    )
  }

  if (path === '/referenties') {
    const references = (await getArchive('reference')).filter((r) => r.path !== '/referenties')
    const isEmptyNotice = (s: Section) =>
      s.content?.kind === 'prose' &&
      JSON.stringify(s.content).includes('nog geen referenties gepubliceerd')
    const visible = sections.filter((s) => !isEmptyNotice(s))
    const ctaIndex = visible.findIndex((s) => s.content?.kind === 'cta')
    const before = ctaIndex === -1 ? visible : visible.slice(0, ctaIndex)
    const after = ctaIndex === -1 ? [] : visible.slice(ctaIndex)
    return (
      <>
        <SectionRenderer sections={before} isHome={false} />
        <ReferenceGrid items={references} />
        {after.length ? <SectionRenderer sections={after} isHome={false} /> : null}
      </>
    )
  }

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
