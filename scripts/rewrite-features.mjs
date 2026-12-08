// Rewrites the /functie/* pages using only two sources:
// 1. Probouws' own texts (old portfolio-item feature pages + the /functies overview on probouws.nl)
// 2. The Dutch Robaws support centre (support.robaws.com/nl)
// Usage: node --env-file=.env.development.local scripts/rewrite-features.mjs [--dry] [--only=slug]
import { createClient } from '@supabase/supabase-js'
import * as cheerio from 'cheerio'
import { generateText, Output } from 'ai'
import { z } from 'zod'
import fs from 'node:fs'

const DRY = process.argv.includes('--dry')
const ONLY = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1]
const PICK_MODEL = 'anthropic/claude-haiku-4.5'
const WRITE_MODEL = 'anthropic/claude-haiku-4.5'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

const clean = (s) => s.replace(/\s+/g, ' ').trim()
const noDashes = (s) => (typeof s === 'string' ? s.replace(/\s*[\u2013\u2014]\s*/g, ', ').replace(/,\s*,/g, ',') : s)
const deepClean = (v) =>
  Array.isArray(v) ? v.map(deepClean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepClean(x)])) : noDashes(v)

async function fetchText(url, max = 7000) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 GrowSocial migration' } })
  if (!res.ok) return ''
  const $ = cheerio.load(await res.text())
  $('script,style,noscript,header,footer,nav,svg,form').remove()
  const root = $('article').first().length ? $('article').first() : $('main').first().length ? $('main').first() : $('body')
  const lines = []
  root.find('h1,h2,h3,h4,p,li').each((_, el) => {
    const t = clean($(el).text())
    if (t && t.length > 2) lines.push(`${el.tagName.toUpperCase()}: ${t}`)
  })
  return [...new Set(lines)].join('\n').slice(0, max)
}

async function supportIndex() {
  const locs = async (u) => [...(await (await fetch(u)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const index = await locs('https://support.robaws.com/sitemap.xml')
  const parts = await Promise.all(index.filter((u) => u.includes('sitemap-articles')).map(locs))
  const urls = [...new Set(parts.flat().filter((u) => u.includes('/nl/article/')))]
  return urls.map((u) => ({ url: u, title: u.split('/article/')[1].replace(/-[a-z0-9]{5,8}\/?$/, '').replace(/-/g, ' ') }))
}

const sectionSchema = z.object({
  eyebrow: z.string().describe('Short uppercase-style label, 1 to 4 words'),
  heading: z.string(),
  lead: z.array(z.string()).min(1).max(3).describe('1 to 3 paragraphs'),
  checks: z.array(z.string()).max(6).describe('Short benefit bullets, may be empty'),
})

const pageSchema = z.object({
  metaTitle: z.string().describe('Max 60 characters, ends with | Probouws'),
  metaDescription: z.string().describe('Max 155 characters'),
  hero: z.object({
    eyebrow: z.string(),
    heading: z.string().describe('Benefit-led H1, max 70 characters'),
    lead: z.string().describe('One or two sentences'),
    checks: z.array(z.string()).min(3).max(4),
  }),
  splits: z.array(sectionSchema).min(2).max(3).describe('Explain how the feature works in Robaws, step by step, concrete'),
  capabilities: z.object({
    eyebrow: z.string(),
    heading: z.string(),
    lead: z.string(),
    items: z.array(z.object({ title: z.string(), text: z.string() })).min(4).max(6),
  }),
  probouws: sectionSchema.describe('Why implement this with Probouws: setup, training, personal support. Only claims from Probouws texts.'),
  faqs: z.array(z.object({ q: z.string(), a: z.string() })).min(4).max(6),
})

const SYSTEM = `Je schrijft websiteteksten voor Probouws (onderdeel van Bouwinfosys), premium implementatiepartner van Robaws in Nederland.
Robaws is alles-in-een bedrijfssoftware voor bouw, installatie en infra. Probouws richt Robaws in, traint teams en geeft persoonlijke support.

Strikte regels:
- Gebruik UITSLUITEND feiten uit de aangeleverde bronnen (Probouws-teksten en Robaws-supportartikelen). Verzin geen functies, getallen, prijzen, klantnamen of integraties.
- Als een bron iets niet zegt, schrijf het dan niet. Liever korter en waar dan langer en verzonnen.
- Nederlands, spreek de lezer aan met "je". Helder, concreet, geen marketingclichés, geen superlatieven.
- Gebruik NOOIT een gedachtestreepje (— of –). Gebruik komma's, dubbele punten of punten.
- Schrijf voor bedrijfseigenaren en projectleiders in bouw en techniek. Leg uit wat het oplevert in de praktijk.
- Supportartikelen zijn handleidingen: vertaal stappen naar voordelen en werking, niet naar klikinstructies.`

async function main() {
  const { data: site } = await db.from('websites').select('id').eq('slug', 'probouws').single()
  const { data: features } = await db
    .from('pages')
    .select('id, path, title')
    .eq('website_id', site.id)
    .eq('page_type', 'feature')
    .is('deleted_at', null)
    .order('path')

  const { data: portfolio } = await db
    .from('pages')
    .select('path, title, page_sections(content, position)')
    .eq('website_id', site.id)
    .eq('page_type', 'portfolio')

  const overview = await fetchText('https://www.probouws.nl/functies/', 9000)
  const support = await supportIndex()
  console.log(`features=${features.length} support articles=${support.length}`)

  const todo = features.filter((f) => !ONLY || f.path.endsWith(`/${ONLY}`))
  const results = []

  for (const feature of todo) {
    const slug = feature.path.split('/').pop()
    try {
      const own = portfolio
        .filter((p) => p.path === `/portfolio-item/${slug}` || p.path.startsWith(`/portfolio-item/${slug}-`))
        .slice(0, 3)
      const ownText = own.map((p) => JSON.stringify(p.page_sections)).join('\n').slice(0, 4000)
      const ownImage = own
        .flatMap((p) => p.page_sections)
        .flatMap((s) => [s.content?.image, ...(s.content?.images ?? []), ...((s.content?.blocks ?? []).filter((b) => b.type === 'image'))])
        .find((i) => i?.src && !/logo|icon/i.test(i.src))

      const { output: pick } = await generateText({
        model: PICK_MODEL,
        output: Output.object({ schema: z.object({ urls: z.array(z.string()).max(4) }) }),
        prompt: `Kies maximaal 4 supportartikelen die het meest relevant zijn voor de Robaws-functie "${feature.title}" (slug: ${slug}). Geef alleen URLs uit de lijst.\n\n${support.map((s) => `${s.url} | ${s.title}`).join('\n')}`,
      })
      const picked = pick.urls.filter((u) => support.some((s) => s.url === u))
      const supportTexts = []
      for (const url of picked) supportTexts.push(`BRON ${url}\n${await fetchText(url, 6000)}`)

      const { output } = await generateText({
        model: WRITE_MODEL,
        system: SYSTEM,
        output: Output.object({ schema: pageSchema }),
        prompt: `Schrijf de functiepagina "${feature.title}" voor probouws.nl.

PROBOUWS-TEKST (oude functiepagina, kort):
${ownText || '(geen aparte tekst)'}

PROBOUWS-TEKST (functie-overzicht op probouws.nl):
${overview}

ROBAWS SUPPORTARTIKELEN:
${supportTexts.join('\n\n') || '(geen)'}`,
      })
      const o = deepClean(output)

      const ctaDemo = { label: 'Plan een gratis demo', href: '/demo-aanvragen', variant: 'primary' }
      const sections = [
        {
          v: 2, kind: 'hero', eyebrow: o.hero.eyebrow, heading: o.hero.heading, level: 1, lead: [o.hero.lead], checks: o.hero.checks,
          ctas: [ctaDemo, { label: 'Alle functies', href: '/functies', variant: 'secondary' }],
          image: ownImage ? { src: ownImage.src, alt: ownImage.alt || feature.title } : null,
        },
        ...o.splits.map((s) => ({ v: 2, kind: 'split', eyebrow: s.eyebrow, heading: s.heading, level: 2, lead: s.lead, checks: s.checks, image: null })),
        {
          v: 2, kind: 'cards', eyebrow: o.capabilities.eyebrow, heading: o.capabilities.heading, level: 2, lead: [o.capabilities.lead],
          items: o.capabilities.items.map((i) => ({ title: i.title, text: i.text, href: null, image: null, meta: null, list: null, price: null })),
        },
        { v: 2, kind: 'checklist', eyebrow: o.probouws.eyebrow, heading: o.probouws.heading, level: 2, lead: o.probouws.lead, checks: o.probouws.checks, ctas: [ctaDemo] },
        { v: 2, kind: 'faq', eyebrow: 'Veelgestelde vragen', heading: `Vragen over ${feature.title.toLowerCase()}`, level: 2, faqs: o.faqs },
        {
          v: 2, kind: 'cta', heading: 'Zien hoe dit werkt voor jouw bedrijf?', level: 2,
          lead: ['In een persoonlijke demo laten we zien hoe Robaws past bij jullie manier van werken.'],
          ctas: [ctaDemo, { label: '088 244 46 90', href: 'tel:0882444690', variant: 'secondary' }],
        },
      ]
      results.push({ path: feature.path, sources: picked, output: o })

      if (DRY) {
        console.log(JSON.stringify({ path: feature.path, sources: picked, sections }, null, 2))
        continue
      }

      await db.from('page_sections').delete().eq('page_id', feature.id)
      const { error } = await db.from('page_sections').insert(
        sections.map((content, position) => ({
          website_id: site.id, page_id: feature.id, section_type: content.kind, position, is_visible: true, content, settings: { sources: picked },
        })),
      )
      if (error) throw error
      const seo = { meta_title: o.metaTitle, meta_description: o.metaDescription }
      const { data: existing } = await db.from('seo_settings').select('id').eq('page_id', feature.id).maybeSingle()
      if (existing) await db.from('seo_settings').update(seo).eq('id', existing.id)
      else await db.from('seo_settings').insert({ website_id: site.id, page_id: feature.id, ...seo })
      await db.from('pages').update({ updated_at: new Date().toISOString() }).eq('id', feature.id)
      console.log(`ok ${feature.path} (${picked.length} support sources)`)
    } catch (err) {
      console.error(`FAIL ${feature.path}: ${err.message}`)
    }
  }
  fs.writeFileSync('/tmp/feature-rewrite.json', JSON.stringify(results, null, 2))
}

main()
