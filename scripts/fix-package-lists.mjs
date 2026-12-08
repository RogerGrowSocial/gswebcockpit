// Completes the Robaws package feature lists to match probouws.nl/prijzen (9 Dec 2026).
// Usage: node --env-file=.env.development.local scripts/fix-package-lists.mjs [--apply]
import { createClient } from '@supabase/supabase-js'

const apply = process.argv.includes('--apply')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

const MISSING = {
  Starter: ['Robaws-app', 'Integratie boekhouding'],
  Go: ['Automation'],
  Pro: ['Goedkeuringsflow', 'Meerdere bedrijven', 'Geavanceerde gebruikersrechten'],
}

const { data: pages, error } = await db.from('pages').select('id, path').in('path', ['/', '/prijzen'])
if (error) throw error

for (const page of pages) {
  const { data: sections, error: secError } = await db.from('page_sections').select('id, content').eq('page_id', page.id)
  if (secError) throw secError
  for (const section of sections) {
    const content = structuredClone(section.content)
    let changed = false
    for (const item of content.items ?? []) {
      const extra = item.price && MISSING[item.title]
      if (!extra || !Array.isArray(item.list)) continue
      const toAdd = extra.filter((entry) => !item.list.includes(entry))
      if (!toAdd.length) continue
      item.list = [...item.list, ...toAdd]
      changed = true
      console.log(`${page.path} ${item.title}: +${toAdd.join(', ')}`)
    }
    if (!changed || !apply) continue
    const { error: updateError } = await db.from('page_sections').update({ content }).eq('id', section.id)
    if (updateError) throw updateError
  }
}
console.log(apply ? 'Applied.' : 'Dry run. Pass --apply to write.')
