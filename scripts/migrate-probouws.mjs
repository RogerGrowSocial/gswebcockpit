// Crawls every URL in the probouws.nl sitemaps and stores a full inventory
// (migration_records) plus renderable pages, sections and SEO metadata.
// Usage: node --env-file=.env.development.local scripts/migrate-probouws.mjs [--limit=N]
import { createHash } from 'node:crypto'
import * as cheerio from 'cheerio'
import { createClient } from '@supabase/supabase-js'

const ORIGIN = 'https://www.probouws.nl'
const CONCURRENCY = 8
const limitArg = process.argv.find((a) => a.startsWith('--limit='))
const LIMIT = limitArg ? Number(limitArg.split('=')[1]) : Infinity

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

const PAGE_TYPES = {
  referenties: 'reference',
  partners: 'partner',
  partner: 'partner',
  'portfolio-item': 'portfolio',
  functie: 'feature',
  oplossingen: 'solution',
  nieuws: 'news',
  integratie: 'integration',
  videos: 'video',
  kennisbank: 'knowledge',
  category: 'taxonomy',
  'portfolio-tag': 'taxonomy',
  'portfolio-category': 'taxonomy',
  'type-integratie': 'taxonomy',
  'branche-relatie': 'taxonomy',
}

async function fetchText(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'user-agent': 'GrowSocial-Migration/1.0 (+https://growsocial.nl)' },
    signal: AbortSignal.timeout(30000),
  })
  return { res, body: await res.text() }
}

async function collectUrls() {
  const { body } = await fetchText(`${ORIGIN}/sitemap_index.xml`)
  const sitemaps = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const urls = new Set()
  for (const sm of sitemaps) {
    if (sm.includes('author-sitemap')) continue
    const { body: xml } = await fetchText(sm)
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      if (!/\.(jpe?g|png|webp|gif|svg)$/i.test(m[1])) urls.add(m[1].trim())
    }
  }
  return [...urls]
}

function toPath(url) {
  const u = new URL(url)
  let p = decodeURIComponent(u.pathname).toLowerCase()
  if (p.length > 1) p = p.replace(/\/+$/, '')
  p = p.replace(/[^a-z0-9\-/._~%]/g, '-')
  return p || '/'
}

function clean(text) {
  return (text || '').replace(/\s+/g, ' ').trim()
}

function absolutize(src) {
  if (!src) return null
  try {
    return new URL(src, ORIGIN).toString()
  } catch {
    return null
  }
}

function extract(html, finalUrl) {
  const $ = cheerio.load(html)
  const meta = (sel) => clean($(sel).attr('content'))
  const structured = []
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      structured.push(JSON.parse($(el).html()))
    } catch {}
  })

  const forms = []
  $('form').each((_, el) => {
    const f = $(el)
    if (f.hasClass('mobile-menu-searchform') || f.attr('role') === 'search') return
    forms.push({
      id: f.attr('id') || null,
      action: f.attr('action') || null,
      fields: f
        .find('input,select,textarea')
        .map((_, i) => ({ name: $(i).attr('name'), type: $(i).attr('type') || i.tagName, required: $(i).is('[aria-required="true"],[required]') }))
        .get()
        .filter((x) => x.name && !['hidden', 'submit'].includes(x.type)),
    })
  })

  const main = $('main#main').length ? $('main#main') : $('main').first()
  main.find('script,style,noscript,form,iframe,svg,header.pb-header,nav,.gform_wrapper').remove()

  const images = []
  const internal = new Set()
  const external = new Set()
  main.find('a[href]').each((_, a) => {
    const href = absolutize($(a).attr('href'))
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:')) return
    if (href.startsWith(ORIGIN)) internal.add(href.split('#')[0])
    else if (href.startsWith('http')) external.add(href)
  })

  const sections = []
  let current = { heading: null, blocks: [] }
  const seenText = new Set()
  main.find('h1,h2,h3,h4,p,li,img,blockquote').each((_, el) => {
    const node = $(el)
    const tag = el.tagName.toLowerCase()
    if (tag === 'img') {
      const src = absolutize(node.attr('data-src') || node.attr('src'))
      if (!src || src.startsWith('data:')) return
      const img = { src, alt: clean(node.attr('alt')) }
      images.push(img)
      current.blocks.push({ type: 'image', ...img })
      return
    }
    if (tag === 'li' && node.find('p').length) return
    if (tag === 'p' && node.parents('li').length) return
    const text = clean(node.text())
    if (!text || text.length < 2) return
    const key = `${tag}:${text}`
    if (seenText.has(key)) return
    seenText.add(key)
    if (tag === 'h1' || tag === 'h2') {
      if (current.heading || current.blocks.length) sections.push(current)
      current = { heading: text, level: tag === 'h1' ? 1 : 2, blocks: [] }
    } else if (tag === 'h3' || tag === 'h4') {
      current.blocks.push({ type: 'heading', text })
    } else if (tag === 'li') {
      const last = current.blocks.at(-1)
      if (last?.type === 'list') last.items.push(text)
      else current.blocks.push({ type: 'list', items: [text] })
    } else if (tag === 'blockquote') {
      current.blocks.push({ type: 'quote', text })
    } else {
      current.blocks.push({ type: 'paragraph', text })
    }
  })
  if (current.heading || current.blocks.length) sections.push(current)

  const mainText = clean(main.text())
  return {
    title: clean($('title').first().text()),
    h1: clean($('h1').first().text()) || null,
    metaTitle: clean($('title').first().text()) || null,
    metaDescription: meta('meta[name="description"]') || null,
    canonical: $('link[rel="canonical"]').attr('href') || finalUrl,
    robots: meta('meta[name="robots"]') || 'index,follow',
    ogImage: meta('meta[property="og:image"]') || null,
    structured,
    forms,
    images,
    internal: [...internal],
    external: [...external],
    sections,
    mainText,
    downloads: [...internal].filter((u) => /\.(pdf|docx?|xlsx?|zip)$/i.test(u)),
    videos: $('iframe[src*="youtube"],iframe[src*="vimeo"],video source')
      .map((_, v) => $(v).attr('src'))
      .get(),
  }
}

async function getWebsiteId() {
  const { data, error } = await supabase.from('websites').select('id').eq('slug', 'probouws').single()
  if (error) throw error
  return data.id
}

async function ensureContactForm(websiteId) {
  await supabase.from('forms').upsert(
    {
      website_id: websiteId,
      key: 'contact',
      name: 'Contact en demo aanvraag',
      description: 'Vervangt Gravity Form 4 op probouws.nl',
      success_message: 'Bedankt voor je bericht. We nemen binnen 1 werkdag contact met je op.',
      notification_emails: [],
    },
    { onConflict: 'website_id,key', ignoreDuplicates: true },
  )
}

async function savePage(websiteId, record, data) {
  const path = toPath(record.original_url)
  const pageType = path === '/' ? 'home' : PAGE_TYPES[path.split('/')[1]] || 'page'
  const title = data.h1 || data.title.split('|')[0].trim() || path
  const { data: existing } = await supabase
    .from('pages')
    .select('id')
    .eq('website_id', websiteId)
    .eq('path', path)
    .is('deleted_at', null)
    .maybeSingle()

  const row = {
    website_id: websiteId,
    path,
    title,
    page_type: pageType,
    template: pageType === 'home' ? 'home' : 'default',
    status: 'published',
    published_at: new Date().toISOString(),
    source_url: record.original_url,
  }
  let pageId = existing?.id
  if (pageId) {
    const { error } = await supabase.from('pages').update(row).eq('id', pageId)
    if (error) throw error
  } else {
    const { data: inserted, error } = await supabase.from('pages').insert(row).select('id').single()
    if (error) throw error
    pageId = inserted.id
  }

  await supabase.from('page_sections').delete().eq('page_id', pageId)
  const sections = data.sections.map((s, i) => ({
    website_id: websiteId,
    page_id: pageId,
    section_type: i === 0 && s.level === 1 ? 'hero' : 'rich_text',
    position: i,
    content: s,
  }))
  if (sections.length) {
    const { error } = await supabase.from('page_sections').insert(sections)
    if (error) throw error
  }

  await supabase.from('seo_settings').delete().eq('page_id', pageId)
  const { error: seoError } = await supabase.from('seo_settings').insert({
    website_id: websiteId,
    page_id: pageId,
    meta_title: data.metaTitle,
    meta_description: data.metaDescription,
    canonical_url: data.canonical,
    robots: data.robots,
    og_image_path: data.ogImage,
    structured_data: data.structured,
  })
  if (seoError) throw seoError
  return path
}

async function processUrl(websiteId, url) {
  const record = { website_id: websiteId, original_url: url }
  try {
    const { res, body } = await fetchText(url)
    record.http_status = res.status
    const redirected = res.url.replace(/\/$/, '') !== url.replace(/\/$/, '')
    if (!res.ok) {
      record.url_category = 'broken'
      record.migration_status = 'blocked'
      return record
    }
    const data = extract(body, res.url)
    const noindex = /noindex/i.test(data.robots)
    record.url_category = redirected ? 'redirect' : noindex ? 'public_noindex' : 'public_indexable'
    record.page_type = PAGE_TYPES[new URL(url).pathname.split('/')[1]] || (new URL(url).pathname === '/' ? 'home' : 'page')
    Object.assign(record, {
      title: data.title,
      h1: data.h1,
      meta_title: data.metaTitle,
      meta_description: data.metaDescription,
      canonical: data.canonical,
      robots: data.robots,
      structured_data: data.structured,
      main_content: data.mainText.slice(0, 50000),
      content_hash: createHash('sha256').update(data.mainText).digest('hex'),
      images: data.images,
      videos: data.videos,
      downloads: data.downloads,
      internal_links: data.internal,
      external_links: data.external,
      forms: data.forms,
      replacement_strategy: data.forms.length ? 'native_form:contact' : 'page_sections',
    })
    if (!redirected) {
      record.new_url = await savePage(websiteId, record, data)
      record.migration_status = 'migrated'
    } else {
      record.new_url = toPath(res.url)
      record.migration_status = 'redirected'
      await supabase
        .from('redirects')
        .upsert(
          { website_id: websiteId, source_path: toPath(url), destination: toPath(res.url), status_code: 301, note: 'Gevonden tijdens migratie' },
          { onConflict: 'website_id,source_path' },
        )
    }
  } catch (err) {
    record.url_category ??= 'broken'
    record.migration_status = 'blocked'
    record.notes = String(err?.message || err).slice(0, 500)
  }
  return record
}

async function main() {
  const websiteId = await getWebsiteId()
  await ensureContactForm(websiteId)
  const urls = (await collectUrls()).slice(0, LIMIT)
  console.log(`Found ${urls.length} URLs`)

  let done = 0
  const stats = {}
  const queue = [...urls]
  async function worker() {
    while (queue.length) {
      const url = queue.shift()
      const record = await processUrl(websiteId, url)
      const { notes, ...dbRecord } = record
      const { error } = await supabase.from('migration_records').upsert(dbRecord, { onConflict: 'website_id,original_url' })
      if (error) console.error('record error', url, error.message)
      if (notes) console.error('page error', url, notes)
      stats[record.migration_status] = (stats[record.migration_status] || 0) + 1
      if (++done % 50 === 0) console.log(`${done}/${urls.length}`, JSON.stringify(stats))
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  console.log('Finished', JSON.stringify(stats))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
