import { createClient } from '@supabase/supabase-js'

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
const UP = 'https://www.probouws.nl/wp-content/uploads'

const SECTOR_IMAGES = {
  Bouw: { src: `${UP}/2023/11/OverOns-Probouws.jpg`, alt: 'Bouwvakkers aan het werk op een bouwproject' },
  Infra: { src: `${UP}/2026/08/Software-voor-infrabedrijven.jpg`, alt: 'Infrawerk met materieel op locatie' },
  Installatie: { src: `${UP}/2024/02/Software-voor-installatiebedrijf.jpg`, alt: 'Installateur aan het werk bij een klant' },
}

async function patch(id, fn) {
  const { data, error } = await db.from('page_sections').select('content').eq('id', id).single()
  if (error) throw error
  const next = fn(structuredClone(data.content))
  const { error: upErr } = await db.from('page_sections').update({ content: next }).eq('id', id)
  if (upErr) throw upErr
  console.log('updated', id)
}

await patch('bb02cde6-34d9-4abb-ba68-8598af11e82f', (c) => {
  c.variant = 'sectors'
  c.heading = c.heading || 'Oplossingen voor jouw vakgebied'
  c.items = c.items.map((it) => ({ ...it, image: SECTOR_IMAGES[it.title] ?? it.image }))
  return c
})

await patch('9a632b67-4d09-46e9-8a36-005d920d9a9a', (c) => {
  c.heading = c.heading || 'Mobiele werkbon Wappy'
  c.highlight = { value: 'Vanaf € 7,- per maand', label: 'Per gebruiker, geen verborgen kosten' }
  return c
})
