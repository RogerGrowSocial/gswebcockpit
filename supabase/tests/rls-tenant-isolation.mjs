// Lokale test van alle migraties en tenant-isolatie met PGlite.
// Gebruik: MIGRATIONS_DIR=supabase/migrations node rls-tenant-isolation.mjs
// (vereist: npm install @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'
import { citext } from '@electric-sql/pglite/contrib/citext'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync, readdirSync } from 'node:fs'

const dir = process.env.MIGRATIONS_DIR ?? 'supabase/migrations'
const db = new PGlite({ extensions: { citext, pgcrypto } })

// Minimale nabootsing van de Supabase-schema's auth en storage
await db.exec(`
  create schema extensions;
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
`)

for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  try {
    await db.exec(readFileSync(`${dir}/${f}`, 'utf8'))
    console.log('OK  ', f)
  } catch (e) {
    console.log('FAIL', f, '\n', e.message, e.position ? `@${e.position}` : '')
    process.exit(1)
  }
}
await db.exec(readFileSync(`${dir}/0006_seed_roles_probouws.sql`, 'utf8'))
console.log('OK   seed is idempotent')

// Twee organisaties, twee gebruikers. Testorg B bevat geen echte klantdata.
await db.exec(`
  grant usage on schema extensions to anon, authenticated;
  grant select, insert, update, delete on all tables in schema public to authenticated;
  grant select on all tables in schema public to anon;
  insert into public.organizations (name, slug, kind) values ('Testorg B', 'testorg-b', 'test');
  insert into public.websites (organization_id, name, slug, studio_name)
    select id, 'Test B', 'test-b', 'Test Studio' from public.organizations where slug = 'testorg-b';
  insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-00000000000a', 'a@probouws.test'),
    ('00000000-0000-0000-0000-00000000000b', 'b@testorg.test');
  insert into public.website_memberships (website_id, user_id, role_key)
    select id, '00000000-0000-0000-0000-00000000000a', 'content_editor' from public.websites where slug = 'probouws';
  insert into public.website_memberships (website_id, user_id, role_key)
    select id, '00000000-0000-0000-0000-00000000000b', 'client_admin' from public.websites where slug = 'test-b';
  insert into public.pages (website_id, path, title)
    select id, '/geheim-b', 'Geheim B' from public.websites where slug = 'test-b';
`)

const A = '00000000-0000-0000-0000-00000000000a'
async function as(uid, sql) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`)
  try {
    return await db.query(sql)
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`)
  }
}
async function fails(fn) {
  try { await fn(); return null } catch (e) { return e }
}
const check = (name, ok) => {
  console.log(ok ? 'PASS' : 'FAIL', name)
  if (!ok) process.exitCode = 1
}

let r = await as(A, `select slug from public.websites`)
check('A ziet alleen Probouws', r.rows.length === 1 && r.rows[0].slug === 'probouws')

r = await as(A, `select * from public.pages where path = '/geheim-b'`)
check('A kan pagina van B niet lezen', r.rows.length === 0)

r = await as(A, `update public.pages set title = 'x' where path = '/geheim-b' returning id`)
check('A kan pagina van B niet wijzigen', r.rows.length === 0)

r = await as(A, `delete from public.pages where path = '/geheim-b' returning id`)
check('A kan pagina van B niet verwijderen', r.rows.length === 0)

const websiteB = (await db.query(`select id from public.websites where slug = 'test-b'`)).rows[0].id
let err = await fails(() => as(A, `insert into public.pages (website_id, path, title)
  values ('${websiteB}', '/x', 'x')`))
check('A kan geen pagina in B aanmaken', !!err && /row-level security/.test(err.message))

r = await as(A, `insert into public.pages (website_id, path, title)
  select id, '/over-ons', 'Over ons' from public.websites where slug = 'probouws' returning id`)
check('A kan concept in Probouws aanmaken', r.rows.length === 1)

err = await fails(() => as(A, `update public.pages set status = 'published' where path = '/over-ons'`))
check('Content Editor kan niet publiceren', !!err && /content.publish/.test(err.message))

err = await fails(() => as(A, `update public.profiles set is_super_admin = true where id = '${A}'`))
check('A kan zichzelf geen super admin maken', !!err)

err = await fails(() => as(A, `insert into public.website_memberships (website_id, user_id, role_key)
  select id, '${A}', 'client_admin' from public.websites where slug = 'probouws'`))
check('Editor kan zichzelf geen hogere rol geven', !!err)

err = await fails(() => db.exec(`insert into public.page_sections (website_id, page_id, section_type)
  select (select id from public.websites where slug = 'probouws'), p.id, 'hero'
  from public.pages p where p.path = '/geheim-b'`))
check('Samengestelde FK blokkeert koppeling tussen tenants', !!err)

r = await as(A, `select count(*)::int as n from public.audit_logs where website_id = (select id from public.websites where slug = 'test-b')`)
check('A ziet geen auditlogs van B', r.rows[0].n === 0)

r = await db.query(`select count(*)::int as n from public.audit_logs`)
check('Auditlogs worden geschreven', r.rows[0].n > 0)

await db.exec(`set role anon`)
r = await db.query(`select count(*)::int as n from public.pages`)
await db.exec(`reset role`)
check('Anoniem ziet geen conceptpagina\'s', r.rows[0].n === 0)
