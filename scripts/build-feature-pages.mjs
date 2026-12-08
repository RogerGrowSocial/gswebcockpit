// Fills /functie/* records that only have a title, using Probouws' own texts only:
// the card text on /functies and the intro plus bullets from the matching /portfolio-item.
// Usage: node --env-file=.env.development.local scripts/build-feature-pages.mjs [--dry]
import { createClient } from '@supabase/supabase-js'

const DRY = process.argv.includes('--dry')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

const base = { v: 2, ctas: [], faqs: [], lead: [], image: null, items: [], level: 2, quote: null, video: null, checks: [], images: [], eyebrow: null, subheads: [] }
const item = (title, text, href) => ({ title, text, href, image: null, meta: null, list: null, price: null })
const tidy = (s) => s.replace(/\s*[\u2013\u2014]\s*/g, ', ').replace(/\s+/g, ' ').trim().replace(/([^.!?])$/, '$1.')

async function sectionsOf(pageId) {
  const { data } = await db.from('page_sections').select('id, content').eq('page_id', pageId).order('position')
  return data ?? []
}

const { data: site } = await db.from('websites').select('id').eq('slug', 'probouws').single()
const { data: pages } = await db
  .from('pages')
  .select('id, path, title, page_type')
  .eq('website_id', site.id)
  .in('page_type', ['feature', 'portfolio', 'page'])
  .is('deleted_at', null)
  .limit(1000)

const overview = pages.find((p) => p.path === '/functies')
const cards = new Map()
for (const s of await sectionsOf(overview.id)) {
  for (const it of s.content.items ?? []) {
    if (!it.href?.startsWith('/functie/') || !it.text) continue
    const generic = it.text.startsWith('Beheer efficiënt elk project')
    if (!cards.has(it.href) || (cards.get(it.href).generic && !generic)) cards.set(it.href, { title: it.title, text: it.text, generic })
  }
}

const features = pages.filter((p) => p.page_type === 'feature' && p.path.startsWith('/functie/'))
let updated = 0
for (const f of features) {
  const existing = await sectionsOf(f.id)
  if (JSON.stringify(existing.map((s) => s.content)).length > 400) continue

  const slug = f.path.split('/').pop()
  const portfolio = pages.find((p) => p.path === `/portfolio-item/${slug}`)
  let intro = null
  let bullets = []
  if (portfolio) {
    for (const s of await sectionsOf(portfolio.id)) {
      for (const b of s.content.blocks ?? []) {
        if (b.type === 'paragraph' && !intro) intro = b.text
        if (b.type === 'list' && !bullets.length) bullets = b.items
      }
    }
  }
  const card = cards.get(f.path)
  const cardText = card && !card.generic ? tidy(card.text) : null
  const lead = [cardText, intro && tidy(intro) !== cardText ? tidy(intro) : null].filter(Boolean)
  if (!lead.length) lead.push(`${f.title} in Robaws, ingericht en begeleid door Probouws.`)

  const related = [...cards.entries()]
    .filter(([href, c]) => href !== f.path && !c.generic)
    .sort(() => 0)
    .filter((_, i, arr) => i % Math.max(1, Math.floor(arr.length / 3)) === 0)
    .slice(0, 3)
    .map(([href, c]) => item(c.title, tidy(c.text), href))

  const next = [
    {
      ...base,
      kind: 'hero',
      level: 1,
      eyebrow: 'Robaws · Functies',
      heading: f.title,
      lead: [lead[0]],
      checks: ['Robaws-partner', 'Advies en inrichting', 'Begeleiding bij implementatie'],
      ctas: [{ href: '/demo-aanvragen', label: 'Plan een gratis demo', variant: 'primary' }],
    },
  ]
  if (bullets.length || lead.length > 1) {
    next.push({
      ...base,
      kind: 'checklist',
      heading: `Wat je regelt met ${f.title.toLowerCase()}`,
      lead: lead.slice(1),
      checks: bullets.map(tidy),
    })
  }
  next.push({ ...base, kind: 'cards', eyebrow: 'Gerelateerde functies', heading: 'Werkt samen met', items: related })
  next.push({
    ...base,
    kind: 'cta',
    heading: `${f.title} zien in jouw eigen werkwijze?`,
    lead: ['In een demo laten we zien hoe dit in Robaws werkt voor jouw type projecten.'],
    ctas: [
      { href: '/demo-aanvragen', label: 'Gratis demo aanvragen', variant: 'primary' },
      { href: '/functies', label: 'Alle functies', variant: 'secondary' },
    ],
  })

  console.log(`${f.path}: ${next.map((s) => s.kind).join(',')} bullets=${bullets.length} lead=${lead.length}`)
  if (DRY) continue

  await db.from('page_sections').delete().eq('page_id', f.id)
  const { error } = await db.from('page_sections').insert(
    next.map((content, position) => ({ website_id: site.id, page_id: f.id, section_type: content.kind, position, is_visible: true, content })),
  )
  if (error) throw error
  const { data: seo } = await db.from('seo_settings').select('id, meta_description').eq('page_id', f.id).maybeSingle()
  if (seo && !seo.meta_description) await db.from('seo_settings').update({ meta_description: lead[0].slice(0, 155) }).eq('id', seo.id)
  updated++
}
console.log(DRY ? 'dry run' : `updated ${updated}`)
