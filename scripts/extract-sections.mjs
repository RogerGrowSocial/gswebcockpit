// Converts a probouws.nl page into structured, layout-aware sections (content v2).
import * as cheerio from 'cheerio'

export const ORIGIN = 'https://www.probouws.nl'

const clean = (t) => (t || '').replace(/\s+/g, ' ').replace(/^[✓✔•·]\s*/, '').trim()

export function toPath(url) {
  const u = new URL(url, ORIGIN)
  let p = decodeURIComponent(u.pathname).toLowerCase()
  if (p.length > 1) p = p.replace(/\/+$/, '')
  p = p.replace(/[^a-z0-9\-/._~%]/g, '-')
  return p || '/'
}

function link(href) {
  if (!href) return null
  href = href.trim()
  if (/^(mailto:|tel:)/i.test(href)) return href.replace(/\s/g, '')
  if (href.startsWith('#') || href.startsWith('javascript')) return null
  try {
    const u = new URL(href, ORIGIN)
    if (u.hostname.replace(/^www\./, '') === 'probouws.nl') {
      if (/\.(pdf|docx?|xlsx?|zip|jpe?g|png|webp)$/i.test(u.pathname)) return u.toString()
      return toPath(u.toString()) + (u.hash || '')
    }
    return u.toString()
  } catch {
    return null
  }
}

function imgSrc($, el) {
  const n = $(el)
  const raw =
    n.attr('data-src') || n.attr('data-lazy-src') || n.attr('src') || (n.attr('srcset') || '').split(' ')[0]
  if (!raw || raw.startsWith('data:')) return null
  try {
    return new URL(raw, ORIGIN).toString()
  } catch {
    return null
  }
}

const isIcon = (src) => /favicon|icon|emoji|spinner|loader|arrow/i.test(src || '')

function image($, el) {
  const src = imgSrc($, el)
  if (!src || /\.svg(\?|$)/i.test(src) && /icon/i.test(src)) return null
  return { src, alt: clean($(el).attr('alt')) }
}

function textOf($, el) {
  return clean($(el).text())
}

const BTN = /button|btn|cta/i

function collectCtas($, root, exclude) {
  const out = []
  const seen = new Set()
  root.find('a[href]').each((_, a) => {
    const n = $(a)
    if (exclude.some((x) => x.has(a))) return
    const cls = n.attr('class') || ''
    if (!BTN.test(cls) && !/text-link/.test(cls)) return
    const href = link(n.attr('href'))
    const label = textOf($, a)
    if (!href || !label || label.length > 60 || seen.has(label + href)) return
    seen.add(label + href)
    out.push({ label, href, variant: /primary/.test(cls) ? 'primary' : /text-link/.test(cls) ? 'link' : 'secondary' })
  })
  if (out.length && !out.some((c) => c.variant === 'primary')) out[0].variant = 'primary'
  return out.slice(0, 3)
}

// Finds the most repeated group of sibling "cards" that each carry a title.
function findItems($, root) {
  let best = null
  root.find('*').each((_, parent) => {
    const kids = $(parent).children().filter((_, k) => !['script', 'style', 'br', 'svg'].includes(k.tagName))
    if (kids.length < 2) return
    const groups = {}
    kids.each((_, k) => {
      const key = `${k.tagName}.${($(k).attr('class') || '').split(/\s+/)[0]}`
      ;(groups[key] ||= []).push(k)
    })
    for (const list of Object.values(groups)) {
      if (list.length < 2) continue
      const titled = list.filter((k) => $(k).find('h3,h4,h5,strong,.title,[class*=title]').length || /^h[3-5]$/.test(k.tagName))
      if (titled.length < 2 || titled.length < list.length * 0.6) continue
      if (list.every((k) => k.tagName === 'li' && !$(k).find('h3,h4,img').length)) continue
      const score = titled.length * 10 + $(list[0]).text().length / 100
      if (!best || score > best.score) best = { score, list: titled, parent }
    }
  })
  return best
}

function itemFrom($, el) {
  const n = $(el)
  const titleEl = /^h[3-5]$/.test(el.tagName) ? n : n.find('h3,h4,h5,[class*=title],strong').first()
  const title = textOf($, titleEl)
  const paras = n
    .find('p')
    .map((_, p) => textOf($, p))
    .get()
    .filter((t) => t && t !== title && !/→$/.test(t))
  const imgEl = n.find('img').first()
  const anchor = el.tagName === 'a' ? n : n.find('a[href]').first()
  const href = link(anchor.attr('href'))
  const meta = textOf($, n.find('time,[class*=date],[class*=meta],[class*=category]').first())
  const list = n
    .find('li')
    .map((_, li) => textOf($, li))
    .get()
    .filter(Boolean)
  const price = textOf($, n.find('[class*=price]').first())
  return {
    title,
    text: paras.slice(0, 3).join(' ') || null,
    href,
    image: imgEl.length ? image($, imgEl[0]) : null,
    meta: meta && meta !== title ? meta.slice(0, 80) : null,
    list: list.length ? list.slice(0, 10) : null,
    price: price && price.length < 40 ? price : null,
  }
}

function extractSection($, el, index, pageVideo) {
  const sec = $(el)
  const cls = sec.attr('class') || ''
  sec.find('script,style,noscript,form,.gform_wrapper,nav,[class*=breadcrumb],[class*=filter]').remove()

  const used = []
  const mark = (nodes) => used.push(new Set(nodes.get ? nodes.get() : nodes))
  const inUsed = (node) => used.some((u) => [...u].some((x) => x === node || $(x).find(node).length || $.contains(x, node)))

  const headingEl = sec.find('h1,h2').first()
  const heading = headingEl.length ? textOf($, headingEl) : null
  const level = headingEl.length && headingEl[0].tagName === 'h1' ? 1 : 2
  if (headingEl.length) mark(headingEl)

  let eyebrow = null
  sec.find('p,span,div').each((_, e) => {
    if (eyebrow) return
    const c = $(e).attr('class') || ''
    if (/eyebrow|pill|kicker|overline|tagline|subtitle-top|label$/i.test(c) && !/logo/i.test(c)) {
      const t = textOf($, e)
      if (t && t.length < 70 && t !== heading) {
        eyebrow = t
        mark($(e))
      }
    }
  })

  // FAQ
  const faqs = []
  sec.find('[class*=faq-item],details,[class*=accordion-item],.elementor-accordion-item,.elementor-toggle-item').each((_, f) => {
    const n = $(f)
    const q = textOf($, n.find('[class*=question],summary,[class*=title],h3,h4,button').first())
    const aEl = n.find('[class*=answer],[class*=content],p').first()
    const a = aEl.length ? textOf($, aEl.parent().is(n) ? aEl : aEl) : ''
    if (q && a && q !== a) faqs.push({ q, a: a.replace(q, '').trim() })
  })
  if (faqs.length) mark(sec.find('[class*=faq-item],details,[class*=accordion-item],.elementor-accordion-item,.elementor-toggle-item'))

  // Quote
  let quote = null
  const bq = sec.find('blockquote').first()
  if (bq.length && textOf($, bq).length > 15) {
    const fig = bq.closest('figure').length ? bq.closest('figure') : bq.parent()
    const author = textOf($, fig.find('figcaption strong, cite, [class*=author], [class*=name]').first())
    const role = textOf($, fig.find('figcaption span, [class*=role], [class*=company]').first())
    const qi = fig.find('img').first()
    quote = { text: textOf($, bq).replace(/^[“"]|[”"]$/g, ''), author: author || null, role: role || null, image: qi.length ? image($, qi[0]) : null }
    mark(fig)
  }

  // Cards
  let items = []
  if (!faqs.length) {
    const found = findItems($, sec)
    if (found) {
      items = found.list.map((k) => itemFrom($, k)).filter((i) => i.title)
      if (items.length >= 2) mark(found.list)
      else items = []
    }
  }

  // Check lists (outside cards/faq)
  const checks = []
  sec.find('ul li, ol li').each((_, li) => {
    if (inUsed(li)) return
    const t = textOf($, li)
    if (t && t.length < 240) checks.push(t)
  })

  const ctas = collectCtas($, sec, used)

  // Images outside cards
  const imgs = []
  sec.find('img').each((_, i) => {
    if (inUsed(i)) return
    const im = image($, i)
    if (im) imgs.push(im)
  })

  const videoSrc = sec.find('iframe[src*="youtube"],iframe[src*="vimeo"],iframe[data-src*="youtube"],video source').first()
  const video = videoSrc.length ? videoSrc.attr('src') || videoSrc.attr('data-src') : null

  const lead = []
  sec.find('p').each((_, p) => {
    if (inUsed(p)) return
    if ($(p).closest('li').length || $(p).closest('a[class*=button]').length) return
    const t = textOf($, p)
    if (t && t.length > 1 && t !== eyebrow && t !== heading && !lead.includes(t)) lead.push(t)
  })

  const subheads = []
  sec.find('h3,h4').each((_, h) => {
    if (inUsed(h)) return
    subheads.push(textOf($, h))
  })

  const logoLike = imgs.length >= 4 && lead.join(' ').length < 160 && !items.length
  let kind = 'prose'
  if (index === 0 && level === 1) kind = 'hero'
  else if (faqs.length) kind = 'faq'
  else if (logoLike || /logo/i.test(cls)) kind = 'logos'
  else if (items.length >= 2) kind = 'cards'
  else if (quote) kind = 'quote'
  else if (video) kind = 'video'
  else if (imgs.length && (lead.length || checks.length)) kind = 'split'
  else if (ctas.length && lead.join(' ').length < 400 && !checks.length && !subheads.length) kind = 'cta'
  else if (checks.length && !subheads.length) kind = 'checklist'
  else if (/pricing/i.test(cls)) kind = 'cards'

  if (kind === 'prose' && subheads.length) {
    // Rebuild in document order so headings stay next to their paragraphs.
    const blocks = []
    sec.find('h3,h4,p,li,img').each((_, n) => {
      if (inUsed(n) && n !== headingEl[0]) return
      const t = n.tagName
      if (t === 'img') {
        const im = image($, n)
        if (im) blocks.push({ type: 'image', ...im })
      } else if (t === 'li') {
        const last = blocks.at(-1)
        const txt = textOf($, n)
        if (!txt) return
        if (last?.type === 'list') last.items.push(txt)
        else blocks.push({ type: 'list', items: [txt] })
      } else if (!$(n).closest('li').length) {
        const txt = textOf($, n)
        if (!txt || txt === eyebrow) return
        blocks.push({ type: t === 'p' ? 'paragraph' : 'heading', text: txt })
      }
    })
    return { v: 2, kind, eyebrow, heading, level, ctas, blocks, sourceClass: cls.slice(0, 80) }
  }

  return {
    v: 2,
    kind,
    eyebrow,
    heading,
    level,
    lead: lead.slice(0, 8),
    checks: checks.slice(0, 16),
    ctas,
    image: kind === 'logos' ? null : imgs[0] || null,
    images: kind === 'logos' ? imgs.slice(0, 40) : imgs.slice(1, 9),
    items: items.slice(0, 40),
    faqs,
    quote,
    video: video || (kind === 'video' ? pageVideo : null),
    subheads,
    sourceClass: cls.slice(0, 80),
  }
}

// Fallback for classic WordPress templates: split the content on h1/h2.
function headingSplit($, main) {
  const sections = []
  let cur = { heading: null, level: 2, blocks: [] }
  const seen = new Set()
  main.find('h1,h2,h3,h4,p,li,img,blockquote').each((_, el) => {
    const n = $(el)
    const tag = el.tagName
    if (tag === 'img') {
      const im = image($, el)
      if (im && !isIcon(im.src)) cur.blocks.push({ type: 'image', ...im })
      return
    }
    if (tag === 'li' && n.find('p').length) return
    if (tag === 'p' && n.parents('li,blockquote').length) return
    const text = textOf($, el)
    if (!text || text.length < 2) return
    const key = `${tag}:${text}`
    if (seen.has(key)) return
    seen.add(key)
    if (tag === 'h1' || tag === 'h2') {
      if (cur.heading || cur.blocks.length) sections.push(cur)
      cur = { heading: text, level: tag === 'h1' ? 1 : 2, blocks: [] }
    } else if (tag === 'h3' || tag === 'h4') cur.blocks.push({ type: 'heading', text })
    else if (tag === 'li') {
      const last = cur.blocks.at(-1)
      if (last?.type === 'list') last.items.push(text)
      else cur.blocks.push({ type: 'list', items: [text] })
    } else if (tag === 'blockquote') cur.blocks.push({ type: 'quote', text })
    else cur.blocks.push({ type: 'paragraph', text })
  })
  if (cur.heading || cur.blocks.length) sections.push(cur)

  return sections.map((s, i) => {
    if (i === 0 && s.level === 1) {
      const paras = []
      const rest = []
      const imgs = []
      for (const b of s.blocks) {
        if (b.type === 'paragraph' && paras.length < 2 && !rest.length) paras.push(b.text)
        else if (b.type === 'image' && !imgs.length && !rest.length) imgs.push(b)
        else rest.push(b)
      }
      const hero = { v: 2, kind: 'hero', heading: s.heading, level: 1, lead: paras, checks: [], ctas: [], image: imgs[0] ? { src: imgs[0].src, alt: imgs[0].alt } : null, images: [], items: [], faqs: [] }
      return rest.length ? [hero, { v: 2, kind: 'prose', heading: null, level: 2, blocks: rest, ctas: [] }] : [hero]
    }
    return [{ v: 2, kind: 'prose', heading: s.heading, level: s.level, blocks: s.blocks, ctas: [] }]
  }).flat()
}

function articleList($, main) {
  const items = []
  main.find('article, [class*=portfolio-entry]').each((_, a) => {
    const n = $(a)
    if (n.parents('article').length || !n.find('a[href]').length) return
    const titleA = n.find('h2 a, h3 a, .entry-title a, [class*=title] a').first()
    const title = textOf($, titleA.length ? titleA : n.find('h2,h3,[class*=title]').first())
    if (!title) return
    const href = link((titleA.length ? titleA : n.find('a[href]').first()).attr('href'))
    const im = n.find('img').first()
    const excerpt = textOf($, n.find('.entry-excerpt, [class*=excerpt], p').first())
    items.push({ title, href, text: excerpt && excerpt !== title ? excerpt.slice(0, 220) : null, image: im.length ? image($, im[0]) : null, meta: textOf($, n.find('time,[class*=date]').first()) || null })
  })
  return items
}

export function extractPage(html, finalUrl) {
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
    if (f.attr('role') === 'search' || /search/.test(f.attr('class') || '')) return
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
  const pageVideoEl = main.find('iframe[src*="youtube"],iframe[src*="vimeo"],iframe[data-src*="youtube"]').first()
  const pageVideo = pageVideoEl.length ? pageVideoEl.attr('src') || pageVideoEl.attr('data-src') : null
  main.find('header.pb-header,.post-pagination-wrap,#comments,.wpex-social-share,.related-posts,[class*=related]').remove()

  const images = main.find('img').map((_, i) => image($, i)).get().filter(Boolean)
  const internal = new Set()
  const external = new Set()
  main.find('a[href]').each((_, a) => {
    const raw = $(a).attr('href')
    if (!raw || /^(mailto:|tel:|#)/.test(raw)) return
    try {
      const u = new URL(raw, ORIGIN)
      if (u.hostname.endsWith('probouws.nl')) internal.add(u.toString().split('#')[0])
      else external.add(u.toString())
    } catch {}
  })

  const topSections = main.find('section').filter((_, e) => !$(e).parents('section').length && $(e).text().trim().length > 0)
  let sections = []
  let template = 'classic'
  if (topSections.length) {
    template = 'sections'
    topSections.each((i, el) => sections.push(extractSection($, el, i, pageVideo)))
    // Make sure the first content block is a hero when the page has an h1 inside it.
    if (sections[0] && sections[0].kind !== 'hero' && sections[0].level === 1) sections[0].kind = 'hero'
    if (!sections.some((s) => s.kind === 'hero')) {
      const h1 = textOf($, main.find('h1').first())
      if (h1) sections.unshift({ v: 2, kind: 'hero', heading: h1, level: 1, lead: [], checks: [], ctas: [], image: null, images: [], items: [], faqs: [] })
    }
  } else {
    const articles = articleList($, main)
    const h1 = textOf($, main.find('h1').first()) || clean($('title').first().text()).split('|')[0].trim()
    if (articles.length >= 2 && main.find('h1').length <= 1) {
      template = 'archive'
      const desc = textOf($, main.find('.term-description, .archive-description, .page-header p').first())
      sections = [
        { v: 2, kind: 'hero', heading: h1, level: 1, lead: desc ? [desc] : [], checks: [], ctas: [], image: null, images: [], items: [], faqs: [] },
        { v: 2, kind: 'cards', heading: null, level: 2, lead: [], checks: [], ctas: [], image: null, images: [], items: articles, faqs: [], variant: 'articles' },
      ]
    } else {
      main.find('script,style,noscript,form,iframe,svg,nav,.gform_wrapper,aside,#sidebar').remove()
      sections = headingSplit($, main)
      if (pageVideo) sections.splice(1, 0, { v: 2, kind: 'video', heading: null, level: 2, lead: [], checks: [], ctas: [], image: null, images: [], items: [], faqs: [], video: pageVideo })
      if (!sections.length && h1) sections = [{ v: 2, kind: 'hero', heading: h1, level: 1, lead: [], checks: [], ctas: [], image: null, images: [], items: [], faqs: [] }]
    }
  }

  const ogImage = meta('meta[property="og:image"]') || null
  const hero = sections.find((s) => s.kind === 'hero')
  if (hero && !hero.image && ogImage && !/logo/i.test(ogImage)) hero.image = { src: ogImage, alt: hero.heading || '' }
  const desc = meta('meta[name="description"]')
  if (hero && !hero.lead?.length && desc && desc.length > 40) hero.lead = [desc]
  if (hero) hero.heading = hero.heading?.replace(/\s+Archieven$/i, '') ?? hero.heading

  const mainText = clean(main.text())
  return {
    template,
    title: clean($('title').first().text()),
    h1: textOf($, $('h1').first()) || null,
    metaTitle: clean($('title').first().text()) || null,
    metaDescription: meta('meta[name="description"]') || null,
    canonical: $('link[rel="canonical"]').attr('href') || finalUrl,
    robots: meta('meta[name="robots"]') || 'index,follow',
    ogImage,
    publishedAt: meta('meta[property="article:published_time"]') || null,
    structured,
    forms,
    images,
    internal: [...internal],
    external: [...external],
    sections: sections.filter((s) => s.heading || s.lead?.length || s.items?.length || s.blocks?.length || s.images?.length || s.faqs?.length || s.video || s.quote),
    mainText,
    downloads: [...internal].filter((u) => /\.(pdf|docx?|xlsx?|zip)$/i.test(u)),
    videos: pageVideo ? [pageVideo] : [],
  }
}
