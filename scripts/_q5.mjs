import { createClient } from '@supabase/supabase-js'
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})
const {data:p} = await db.from('pages').select('id').eq('path','/prijzen').single()
const {data} = await db.from('page_sections').select('id,position,content').eq('page_id',p.id).order('position')
for (const r of data) console.log(r.position, r.content.kind, r.content.heading, JSON.stringify(r.content).match(/[^"]{0,80}gebruiker[^"]{0,80}/gi)?.join(' || ') ?? '')
