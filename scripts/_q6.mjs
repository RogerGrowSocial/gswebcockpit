import { createClient } from '@supabase/supabase-js'
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})
const {data:pages} = await db.from('pages').select('id,path').in('path',['/prijzen','/','/wappy-mobiele-werkbon-app','/mobiele-werkbon-app'])
for (const p of pages){const {data} = await db.from('page_sections').select('position,content').eq('page_id',p.id).order('position')
for (const r of data) for (const it of r.content.items||[]) if (it.price) console.log(p.path,r.position,JSON.stringify({t:it.title,price:it.price,meta:it.meta,text:it.text?.slice(0,90),list:it.list?.length}))}
const {data:w}=await db.from('pages').select('path').ilike('path','%wappy%'); console.log(w)
