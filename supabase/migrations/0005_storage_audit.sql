-- =====================================================================
-- 0005: Supabase Storage buckets, storage-policies en audit-triggers
-- =====================================================================

-- ---------------------------------------------------------------------
-- Buckets
-- website-media:  publiek leesbaar (afbeeldingen, downloads van de site)
-- private-files:  privé (bijlagen van aanvragen, interne documenten)
-- Pad-conventie:  {website_id}/{map}/{bestand}
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('website-media', 'website-media', true, 52428800, array[
    'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml',
    'video/mp4', 'video/webm', 'application/pdf'
  ]),
  ('private-files', 'private-files', false, 26214400, null)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.try_uuid(p_value text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p_value::uuid;
exception when others then
  return null;
end;
$$;

create or replace function public.storage_website_id(p_object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select public.try_uuid(split_part(p_object_name, '/', 1));
$$;

-- website-media
create policy website_media_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'website-media'
    and public.has_website_permission(public.storage_website_id(name), 'media.view')
  );

create policy website_media_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'website-media'
    and public.has_website_permission(public.storage_website_id(name), 'media.upload')
  );

create policy website_media_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'website-media'
    and public.has_website_permission(public.storage_website_id(name), 'media.upload')
  )
  with check (
    bucket_id = 'website-media'
    and public.has_website_permission(public.storage_website_id(name), 'media.upload')
  );

create policy website_media_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'website-media'
    and public.has_website_permission(public.storage_website_id(name), 'media.delete')
  );

-- private-files: lezen alleen met aanvragen- of mediarechten
create policy private_files_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'private-files'
    and (
      public.has_website_permission(public.storage_website_id(name), 'submissions.view')
      or public.has_website_permission(public.storage_website_id(name), 'media.view')
    )
  );

create policy private_files_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'private-files'
    and public.has_website_permission(public.storage_website_id(name), 'media.upload')
  );

create policy private_files_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'private-files'
    and public.has_website_permission(public.storage_website_id(name), 'media.delete')
  );

-- ---------------------------------------------------------------------
-- Audit-triggers
-- Schrijft iedere insert, update en delete op beveiligingsgevoelige
-- tabellen naar audit_logs, inclusief de uitvoerende gebruiker.
-- ---------------------------------------------------------------------
create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row        jsonb;
  v_old        jsonb;
  v_new        jsonb;
  v_website_id uuid;
  v_org_id     uuid;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    v_old := to_jsonb(old);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    v_new := to_jsonb(new);
  end if;
  v_row := coalesce(v_new, v_old);

  if tg_table_name = 'websites' then
    v_website_id := (v_row ->> 'id')::uuid;
    v_org_id := (v_row ->> 'organization_id')::uuid;
  elsif tg_table_name = 'organizations' then
    v_org_id := (v_row ->> 'id')::uuid;
  elsif tg_table_name = 'organization_memberships' then
    v_org_id := (v_row ->> 'organization_id')::uuid;
  else
    v_website_id := public.try_uuid(v_row ->> 'website_id');
  end if;

  if tg_op = 'UPDATE' and v_old - 'updated_at' = v_new - 'updated_at' then
    return new;
  end if;

  insert into public.audit_logs (
    organization_id, website_id, actor_id, action, table_name, record_id, old_data, new_data
  ) values (
    v_org_id,
    v_website_id,
    (select auth.uid()),
    lower(tg_op),
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'website_id'),
    v_old,
    v_new
  );

  return coalesce(new, old);
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'organizations', 'websites', 'website_domains',
    'organization_memberships', 'website_memberships',
    'website_settings', 'branding_settings',
    'pages', 'content_types', 'content_entries',
    'navigation_menus', 'navigation_items',
    'media_assets', 'forms', 'form_fields', 'form_submissions',
    'seo_settings', 'redirects', 'integration_settings',
    'ai_suggestions', 'deployment_records', 'role_permissions'
  ] loop
    execute format(
      'create trigger %1$I after insert or update or delete on public.%2$I
         for each row execute function public.write_audit_log()',
      t || '_audit', t);
  end loop;
end;
$$;

-- Profielwijzigingen van rechten apart loggen
create or replace function public.audit_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_super_admin is distinct from old.is_super_admin
     or new.mfa_required is distinct from old.mfa_required then
    insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
    values (
      (select auth.uid()),
      'privilege_change',
      'profiles',
      new.id::text,
      jsonb_build_object('is_super_admin', old.is_super_admin, 'mfa_required', old.mfa_required),
      jsonb_build_object('is_super_admin', new.is_super_admin, 'mfa_required', new.mfa_required)
    );
  end if;
  return new;
end;
$$;

create trigger profiles_audit_privileges
  after update on public.profiles
  for each row execute function public.audit_profile_privileges();

-- Triggerfuncties zijn geen publieke RPC's
revoke execute on function public.write_audit_log() from public, anon, authenticated;
revoke execute on function public.audit_profile_privileges() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
