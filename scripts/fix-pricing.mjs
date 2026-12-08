// Aligns price cards and FAQ with probouws.nl/prijzen (data-monthly / data-yearly values, 8 Dec 2026).
// Usage: node --env-file=.env.development.local scripts/fix-pricing.mjs
import { createClient } from '@supabase/supabase-js'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

const MONTHLY = {
  Starter: { price: '€ 39,-', extra: ['€ 24,-', '€ 29,-'] },
  Go: { price: '€ 69,-', extra: ['€ 49,-', '€ 59,-'] },
  Pro: { price: '€ 139,-', extra: ['€ 89,-', '€ 107,-'] },
  Basis: { price: '€ 8,-' },
  Standaard: { price: '€ 17,-' },
  Teams: { price: '€ 25,-' },
}

const { data: pages } = await db.from('pages').select('id, path').in('path', ['/', '/prijzen'])
for (const page of pages) {
  const { data: sections } = await db.from('page_sections').select('id, content').eq('page_id', page.id)
  for (const s of sections) {
    let changed = false
    const content = structuredClone(s.content)
    for (const item of content.items ?? []) {
      const m = item.price && MONTHLY[item.title]
      if (!m) continue
      item.priceMonthly = m.price
      item.textMonthly = m.extra && item.text ? item.text.replace(m.extra[0], m.extra[1]) : null
      changed = true
    }
    for (const faq of content.faqs ?? []) {
      const before = JSON.stringify(faq)
      const fix = (t) =>
        t
          .replace('Elk pakket bevat 2 gebruikerslicenties.', 'In elk pakket is 1 gebruiker inbegrepen.')
          .replace(/Bij jaarlijkse betaling krijg je korting\.?/, 'Bij jaarlijkse betaling krijg je 17% korting op de licenties.')
      if (typeof faq.a === 'string') faq.a = fix(faq.a)
      if (JSON.stringify(faq) !== before) changed = true
    }
    if (!changed) continue
    const { error } = await db.from('page_sections').update({ content }).eq('id', s.id)
    if (error) throw error
    console.log('updated', page.path, s.id)
  }
}

const { data: all } = await db.from('page_sections').select('content').limit(5000)
console.log('sections still mentioning "2 gebruikerslicenties":', all.filter((r) => JSON.stringify(r.content).includes('2 gebruikerslicenties')).length)
