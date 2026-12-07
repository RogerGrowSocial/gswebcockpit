-- Gecombineerde migraties 0001 t/m 0006. Plak dit volledig in de Supabase SQL Editor en klik op Run.

-- >>> migrations/0001_core_tenancy.sql
-- =====================================================================
-- GrowSocial Website Cockpit
-- 0001: Kern multi-tenancy, gebruikers, rollen, rechten en hulpfuncties
-- Uitvoeren in: Supabase SQL Editor, als eerste bestand.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------
-- Generieke trigger: updated_at bijwerken
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Profielen (1:1 met auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  email           extensions.citext not null unique,
  full_name       text,
  avatar_url      text,
  is_super_admin  boolean not null default false,
  mfa_required    boolean not null default false,
  last_seen_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Rollen en rechten
-- ---------------------------------------------------------------------
create table public.roles (
  key          text primary key,
  name         text not null,
  description  text,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create table public.permissions (
  key          text primary key,
  description  text not null,
  created_at   timestamptz not null default now()
);

create table public.role_permissions (
  role_key        text not null references public.roles (key) on delete cascade,
  permission_key  text not null references public.permissions (key) on delete cascade,
  primary key (role_key, permission_key)
);

-- ---------------------------------------------------------------------
-- Organisaties en websites
-- ---------------------------------------------------------------------
create table public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        extensions.citext not null unique,
  kind        text not null default 'client' check (kind in ('agency', 'client', 'test')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

create table public.websites (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete restrict,
  name             text not null,
  slug             extensions.citext not null unique,
  studio_name      text not null,
  status           text not null default 'development'
                   check (status in ('development', 'staging', 'live', 'paused', 'archived')),
  environment      text not null default 'development'
                   check (environment in ('development', 'test', 'production')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz,
  unique (id, organization_id)
);

create index websites_organization_id_idx on public.websites (organization_id);

create trigger websites_set_updated_at
  before update on public.websites
  for each row execute function public.set_updated_at();

create table public.website_domains (
  id           uuid primary key default gen_random_uuid(),
  website_id   uuid not null references public.websites (id) on delete cascade,
  domain       extensions.citext not null unique,
  is_primary   boolean not null default false,
  environment  text not null default 'production'
               check (environment in ('development', 'test', 'production')),
  verified_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index website_domains_website_id_idx on public.website_domains (website_id);
create unique index website_domains_one_primary_idx
  on public.website_domains (website_id, environment) where is_primary;

create trigger website_domains_set_updated_at
  before update on public.website_domains
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Lidmaatschappen
-- ---------------------------------------------------------------------
create table public.organization_memberships (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  user_id          uuid not null references public.profiles (id) on delete cascade,
  role_key         text not null references public.roles (key),
  invited_by       uuid references public.profiles (id) on delete set null,
  revoked_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index organization_memberships_user_id_idx on public.organization_memberships (user_id);

create trigger organization_memberships_set_updated_at
  before update on public.organization_memberships
  for each row execute function public.set_updated_at();

create table public.website_memberships (
  id          uuid primary key default gen_random_uuid(),
  website_id  uuid not null references public.websites (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role_key    text not null references public.roles (key),
  invited_by  uuid references public.profiles (id) on delete set null,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (website_id, user_id)
);

create index website_memberships_user_id_idx on public.website_memberships (user_id);

create trigger website_memberships_set_updated_at
  before update on public.website_memberships
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Website-instellingen en branding
-- ---------------------------------------------------------------------
create table public.website_settings (
  website_id        uuid primary key references public.websites (id) on delete cascade,
  default_locale    text not null default 'nl-NL',
  timezone          text not null default 'Europe/Amsterdam',
  enabled_modules   text[] not null default '{}',
  contact_email     text,
  notification_emails text[] not null default '{}',
  settings          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger website_settings_set_updated_at
  before update on public.website_settings
  for each row execute function public.set_updated_at();

create table public.branding_settings (
  website_id     uuid primary key references public.websites (id) on delete cascade,
  logo_path      text,
  logo_dark_path text,
  favicon_path   text,
  colors         jsonb not null default '{}'::jsonb,
  typography     jsonb not null default '{}'::jsonb,
  tokens         jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create trigger branding_settings_set_updated_at
  before update on public.branding_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Autorisatie-hulpfuncties
-- SECURITY DEFINER zodat RLS-policies deze kunnen gebruiken zonder
-- recursie op de membership-tabellen.
-- ---------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_super_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

create or replace function public.has_website_permission(p_website_id uuid, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_super_admin()
    or exists (
      select 1
      from public.website_memberships wm
      join public.role_permissions rp on rp.role_key = wm.role_key
      join public.websites w on w.id = wm.website_id
      where wm.website_id = p_website_id
        and wm.user_id = (select auth.uid())
        and wm.revoked_at is null
        and w.deleted_at is null
        and rp.permission_key = p_permission
    )
    or exists (
      select 1
      from public.websites w
      join public.organization_memberships om on om.organization_id = w.organization_id
      join public.role_permissions rp on rp.role_key = om.role_key
      where w.id = p_website_id
        and w.deleted_at is null
        and om.user_id = (select auth.uid())
        and om.revoked_at is null
        and rp.permission_key = p_permission
    );
$$;

create or replace function public.has_website_access(p_website_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_website_permission(p_website_id, 'website.view');
$$;

create or replace function public.has_organization_access(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.is_super_admin()
    or exists (
      select 1 from public.organization_memberships om
      where om.organization_id = p_organization_id
        and om.user_id = (select auth.uid())
        and om.revoked_at is null
    )
    or exists (
      select 1
      from public.website_memberships wm
      join public.websites w on w.id = wm.website_id
      where w.organization_id = p_organization_id
        and wm.user_id = (select auth.uid())
        and wm.revoked_at is null
    );
$$;

create or replace function public.accessible_website_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select w.id from public.websites w
  where w.deleted_at is null
    and public.has_website_permission(w.id, 'website.view');
$$;

revoke execute on function public.is_super_admin() from public, anon;
revoke execute on function public.has_website_permission(uuid, text) from public, anon;
revoke execute on function public.has_website_access(uuid) from public, anon;
revoke execute on function public.has_organization_access(uuid) from public, anon;
revoke execute on function public.accessible_website_ids() from public, anon;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.has_website_permission(uuid, text) to authenticated;
grant execute on function public.has_website_access(uuid) to authenticated;
grant execute on function public.has_organization_access(uuid) to authenticated;
grant execute on function public.accessible_website_ids() to authenticated;

-- Gebruikers mogen zichzelf nooit super admin maken. Alleen de SQL Editor
-- of de service role (geen auth.uid()) of een bestaande super admin mag dit.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.is_super_admin is distinct from old.is_super_admin
      or new.mfa_required is distinct from old.mfa_required
      or new.email is distinct from old.email)
     and (select auth.uid()) is not null
     and not public.is_super_admin() then
    raise exception 'Niet toegestaan om beveiligde profielvelden te wijzigen';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_privileges
  before update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles                 enable row level security;
alter table public.roles                    enable row level security;
alter table public.permissions              enable row level security;
alter table public.role_permissions         enable row level security;
alter table public.organizations            enable row level security;
alter table public.websites                 enable row level security;
alter table public.website_domains          enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.website_memberships      enable row level security;
alter table public.website_settings         enable row level security;
alter table public.branding_settings        enable row level security;

-- Profielen: eigen profiel, collega's binnen gedeelde websites, of super admin
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or public.is_super_admin()
    or exists (
      select 1 from public.website_memberships wm
      where wm.user_id = profiles.id
        and wm.revoked_at is null
        and public.has_website_permission(wm.website_id, 'website.manage_users')
    )
  );

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or public.is_super_admin())
  with check (id = (select auth.uid()) or public.is_super_admin());

-- Rollen en rechten: leesbaar voor ingelogde gebruikers, alleen super admin wijzigt
create policy roles_select on public.roles for select to authenticated using (true);
create policy permissions_select on public.permissions for select to authenticated using (true);
create policy role_permissions_select on public.role_permissions for select to authenticated using (true);

create policy roles_admin on public.roles for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy permissions_admin on public.permissions for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy role_permissions_admin on public.role_permissions for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Organisaties
create policy organizations_select on public.organizations
  for select to authenticated
  using (deleted_at is null and public.has_organization_access(id) or public.is_super_admin());

create policy organizations_admin on public.organizations
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Websites
create policy websites_select on public.websites
  for select to authenticated
  using (public.has_website_permission(id, 'website.view'));

create policy websites_update on public.websites
  for update to authenticated
  using (public.has_website_permission(id, 'website.manage_settings'))
  with check (public.has_website_permission(id, 'website.manage_settings'));

create policy websites_insert_admin on public.websites
  for insert to authenticated
  with check (public.is_super_admin());

create policy websites_delete_admin on public.websites
  for delete to authenticated
  using (public.is_super_admin());

-- Domeinen (lezen voor teamleden, beheer voor super admin / website manager)
create policy website_domains_select on public.website_domains
  for select to authenticated
  using (public.has_website_permission(website_id, 'website.view'));

create policy website_domains_write on public.website_domains
  for all to authenticated
  using (public.has_website_permission(website_id, 'deployments.manage'))
  with check (public.has_website_permission(website_id, 'deployments.manage'));

-- Lidmaatschappen
create policy organization_memberships_select on public.organization_memberships
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_super_admin());

create policy organization_memberships_admin on public.organization_memberships
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy website_memberships_select on public.website_memberships
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.has_website_permission(website_id, 'website.manage_users')
  );

-- Klantbeheerders mogen geen GrowSocial- of beheerdersrollen uitdelen.
create policy website_memberships_write on public.website_memberships
  for all to authenticated
  using (public.has_website_permission(website_id, 'website.manage_users'))
  with check (
    public.has_website_permission(website_id, 'website.manage_users')
    and (
      public.is_super_admin()
      or public.has_website_permission(website_id, 'deployments.manage')
      or role_key not in ('website_manager', 'client_admin')
    )
  );

-- Instellingen en branding
create policy website_settings_select on public.website_settings
  for select to authenticated
  using (public.has_website_permission(website_id, 'website.view'));

create policy website_settings_write on public.website_settings
  for all to authenticated
  using (public.has_website_permission(website_id, 'website.manage_settings'))
  with check (public.has_website_permission(website_id, 'website.manage_settings'));

create policy branding_settings_select on public.branding_settings
  for select to authenticated
  using (public.has_website_permission(website_id, 'website.view'));

create policy branding_settings_write on public.branding_settings
  for all to authenticated
  using (public.has_website_permission(website_id, 'website.manage_settings'))
  with check (public.has_website_permission(website_id, 'website.manage_settings'));

-- Publieke website mag branding van actieve websites lezen
create policy branding_settings_public_select on public.branding_settings
  for select to anon
  using (exists (
    select 1 from public.websites w
    where w.id = branding_settings.website_id
      and w.deleted_at is null
      and w.status in ('staging', 'live')
  ));

create policy website_domains_public_select on public.website_domains
  for select to anon
  using (exists (
    select 1 from public.websites w
    where w.id = website_domains.website_id
      and w.deleted_at is null
      and w.status in ('staging', 'live')
  ));

-- >>> migrations/0002_content.sql
-- =====================================================================
-- 0002: Pagina's, secties, versies, contenttypes en navigatie
-- Iedere tabel bevat website_id. Kindtabellen gebruiken samengestelde
-- foreign keys (id, website_id), zodat een record nooit aan een record
-- van een andere website gekoppeld kan worden.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Pagina's
-- ---------------------------------------------------------------------
create table public.pages (
  id                    uuid primary key default gen_random_uuid(),
  website_id            uuid not null references public.websites (id) on delete cascade,
  parent_id             uuid,
  path                  text not null check (path ~ '^/[a-z0-9\-/._~%]*$'),
  title                 text not null,
  page_type             text not null default 'page',
  template              text not null default 'default',
  status                text not null default 'draft'
                        check (status in ('draft', 'in_review', 'scheduled', 'published', 'archived')),
  published_version_id  uuid,
  scheduled_at          timestamptz,
  published_at          timestamptz,
  source_url            text,
  created_by            uuid references public.profiles (id) on delete set null,
  updated_by            uuid references public.profiles (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz,
  unique (id, website_id),
  foreign key (parent_id, website_id) references public.pages (id, website_id) on delete set null (parent_id)
);

create unique index pages_website_path_unique
  on public.pages (website_id, path) where deleted_at is null;
create index pages_website_status_idx on public.pages (website_id, status);
create index pages_parent_id_idx on public.pages (parent_id);

create trigger pages_set_updated_at
  before update on public.pages
  for each row execute function public.set_updated_at();

create table public.page_versions (
  id              uuid primary key default gen_random_uuid(),
  website_id      uuid not null,
  page_id         uuid not null,
  version_number  int not null,
  title           text not null,
  snapshot        jsonb not null,
  change_note     text,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (page_id, version_number),
  unique (id, website_id),
  foreign key (page_id, website_id) references public.pages (id, website_id) on delete cascade
);

create index page_versions_page_id_idx on public.page_versions (page_id, version_number desc);

alter table public.pages
  add constraint pages_published_version_fk
  foreign key (published_version_id, website_id)
  references public.page_versions (id, website_id)
  on delete set null (published_version_id);

-- ---------------------------------------------------------------------
-- Secties (werkkopie) en sectieversies
-- ---------------------------------------------------------------------
create table public.page_sections (
  id           uuid primary key default gen_random_uuid(),
  website_id   uuid not null,
  page_id      uuid not null,
  section_type text not null,
  position     int not null default 0,
  is_visible   boolean not null default true,
  content      jsonb not null default '{}'::jsonb,
  settings     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, website_id),
  foreign key (page_id, website_id) references public.pages (id, website_id) on delete cascade
);

create index page_sections_page_position_idx on public.page_sections (page_id, position);

create trigger page_sections_set_updated_at
  before update on public.page_sections
  for each row execute function public.set_updated_at();

create table public.section_versions (
  id              uuid primary key default gen_random_uuid(),
  website_id      uuid not null,
  section_id      uuid not null,
  version_number  int not null,
  content         jsonb not null,
  settings        jsonb not null default '{}'::jsonb,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (section_id, version_number),
  foreign key (section_id, website_id) references public.page_sections (id, website_id) on delete cascade
);

-- ---------------------------------------------------------------------
-- Contenttypes en entries (nieuws, referenties, branches, modules, FAQ)
-- ---------------------------------------------------------------------
create table public.content_types (
  id           uuid primary key default gen_random_uuid(),
  website_id   uuid not null references public.websites (id) on delete cascade,
  key          text not null check (key ~ '^[a-z][a-z0-9_]*$'),
  name         text not null,
  description  text,
  schema       jsonb not null default '{}'::jsonb,
  route_prefix text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (website_id, key),
  unique (id, website_id)
);

create trigger content_types_set_updated_at
  before update on public.content_types
  for each row execute function public.set_updated_at();

create table public.content_entries (
  id                uuid primary key default gen_random_uuid(),
  website_id        uuid not null,
  content_type_id   uuid not null,
  slug              text not null check (slug ~ '^[a-z0-9][a-z0-9\-]*$'),
  title             text not null,
  data              jsonb not null default '{}'::jsonb,
  status            text not null default 'draft'
                    check (status in ('draft', 'in_review', 'scheduled', 'published', 'archived')),
  scheduled_at      timestamptz,
  published_at      timestamptz,
  source_url        text,
  created_by        uuid references public.profiles (id) on delete set null,
  updated_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, website_id),
  foreign key (content_type_id, website_id) references public.content_types (id, website_id) on delete restrict
);

create unique index content_entries_slug_unique
  on public.content_entries (content_type_id, slug) where deleted_at is null;
create index content_entries_website_status_idx
  on public.content_entries (website_id, status, published_at desc);

create trigger content_entries_set_updated_at
  before update on public.content_entries
  for each row execute function public.set_updated_at();

create table public.content_relationships (
  id              uuid primary key default gen_random_uuid(),
  website_id      uuid not null,
  from_entry_id   uuid not null,
  to_entry_id     uuid not null,
  relation_type   text not null,
  position        int not null default 0,
  created_at      timestamptz not null default now(),
  unique (from_entry_id, to_entry_id, relation_type),
  check (from_entry_id <> to_entry_id),
  foreign key (from_entry_id, website_id) references public.content_entries (id, website_id) on delete cascade,
  foreign key (to_entry_id, website_id) references public.content_entries (id, website_id) on delete cascade
);

create index content_relationships_to_idx on public.content_relationships (to_entry_id);

-- ---------------------------------------------------------------------
-- Navigatie
-- ---------------------------------------------------------------------
create table public.navigation_menus (
  id          uuid primary key default gen_random_uuid(),
  website_id  uuid not null references public.websites (id) on delete cascade,
  key         text not null,
  name        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (website_id, key),
  unique (id, website_id)
);

create trigger navigation_menus_set_updated_at
  before update on public.navigation_menus
  for each row execute function public.set_updated_at();

create table public.navigation_items (
  id          uuid primary key default gen_random_uuid(),
  website_id  uuid not null,
  menu_id     uuid not null,
  parent_id   uuid,
  label       text not null,
  page_id     uuid,
  url         text,
  open_in_new_tab boolean not null default false,
  position    int not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, website_id),
  check (page_id is not null or url is not null),
  foreign key (menu_id, website_id) references public.navigation_menus (id, website_id) on delete cascade,
  foreign key (parent_id, website_id) references public.navigation_items (id, website_id) on delete cascade,
  foreign key (page_id, website_id) references public.pages (id, website_id) on delete set null (page_id)
);

create index navigation_items_menu_position_idx on public.navigation_items (menu_id, parent_id, position);

create trigger navigation_items_set_updated_at
  before update on public.navigation_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.pages                 enable row level security;
alter table public.page_versions         enable row level security;
alter table public.page_sections         enable row level security;
alter table public.section_versions      enable row level security;
alter table public.content_types         enable row level security;
alter table public.content_entries       enable row level security;
alter table public.content_relationships enable row level security;
alter table public.navigation_menus      enable row level security;
alter table public.navigation_items      enable row level security;

-- Standaardpolicies: lezen met content.view, schrijven met content.edit
do $$
declare
  t text;
begin
  foreach t in array array[
    'pages', 'page_versions', 'page_sections', 'section_versions',
    'content_entries', 'content_relationships',
    'navigation_menus', 'navigation_items'
  ] loop
    execute format(
      'create policy %1$I on public.%2$I for select to authenticated
         using (public.has_website_permission(website_id, ''content.view''))',
      t || '_select', t);
    execute format(
      'create policy %1$I on public.%2$I for insert to authenticated
         with check (public.has_website_permission(website_id, ''content.edit''))',
      t || '_insert', t);
    execute format(
      'create policy %1$I on public.%2$I for update to authenticated
         using (public.has_website_permission(website_id, ''content.edit''))
         with check (public.has_website_permission(website_id, ''content.edit''))',
      t || '_update', t);
    execute format(
      'create policy %1$I on public.%2$I for delete to authenticated
         using (public.has_website_permission(website_id, ''content.publish''))',
      t || '_delete', t);
  end loop;
end;
$$;

-- Contenttypes zijn structuur: alleen beheerders mogen wijzigen
create policy content_types_select on public.content_types
  for select to authenticated
  using (public.has_website_permission(website_id, 'content.view'));

create policy content_types_write on public.content_types
  for all to authenticated
  using (public.has_website_permission(website_id, 'website.manage_settings'))
  with check (public.has_website_permission(website_id, 'website.manage_settings'));

-- Publiceren mag alleen met content.publish. Editors kunnen de status
-- niet zelf op published of scheduled zetten.
create or replace function public.enforce_publish_permission()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  if new.status in ('published', 'scheduled')
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
     and not public.has_website_permission(new.website_id, 'content.publish') then
    raise exception 'Publiceren vereist het recht content.publish';
  end if;

  if tg_table_name = 'pages'
     and tg_op = 'UPDATE'
     and new.published_version_id is distinct from old.published_version_id
     and not public.has_website_permission(new.website_id, 'content.publish') then
    raise exception 'Publiceren vereist het recht content.publish';
  end if;

  return new;
end;
$$;

create trigger pages_enforce_publish
  before insert or update on public.pages
  for each row execute function public.enforce_publish_permission();

create trigger content_entries_enforce_publish
  before insert or update on public.content_entries
  for each row execute function public.enforce_publish_permission();

-- ---------------------------------------------------------------------
-- Publieke leesrechten voor de live website (alleen gepubliceerd)
-- ---------------------------------------------------------------------
create or replace function public.is_public_website(p_website_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.websites w
    where w.id = p_website_id
      and w.deleted_at is null
      and w.status in ('staging', 'live')
  );
$$;

grant execute on function public.is_public_website(uuid) to anon, authenticated;

create policy pages_public_select on public.pages
  for select to anon
  using (status = 'published' and deleted_at is null and public.is_public_website(website_id));

create policy page_versions_public_select on public.page_versions
  for select to anon
  using (
    public.is_public_website(website_id)
    and exists (
      select 1 from public.pages p
      where p.published_version_id = page_versions.id
        and p.status = 'published'
        and p.deleted_at is null
    )
  );

create policy content_types_public_select on public.content_types
  for select to anon
  using (public.is_public_website(website_id));

create policy content_entries_public_select on public.content_entries
  for select to anon
  using (status = 'published' and deleted_at is null and public.is_public_website(website_id));

create policy content_relationships_public_select on public.content_relationships
  for select to anon
  using (public.is_public_website(website_id));

create policy navigation_menus_public_select on public.navigation_menus
  for select to anon
  using (public.is_public_website(website_id));

create policy navigation_items_public_select on public.navigation_items
  for select to anon
  using (is_visible and public.is_public_website(website_id));

-- >>> migrations/0003_media_forms.sql
-- =====================================================================
-- 0003: Media, formulieren en aanvragen
-- =====================================================================

-- ---------------------------------------------------------------------
-- Media
-- Bestandspaden in Storage beginnen altijd met {website_id}/
-- ---------------------------------------------------------------------
create table public.media_folders (
  id          uuid primary key default gen_random_uuid(),
  website_id  uuid not null references public.websites (id) on delete cascade,
  parent_id   uuid,
  name        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, website_id),
  unique nulls not distinct (website_id, parent_id, name),
  foreign key (parent_id, website_id) references public.media_folders (id, website_id) on delete cascade
);

create trigger media_folders_set_updated_at
  before update on public.media_folders
  for each row execute function public.set_updated_at();

create table public.media_assets (
  id             uuid primary key default gen_random_uuid(),
  website_id     uuid not null references public.websites (id) on delete cascade,
  folder_id      uuid,
  bucket         text not null default 'website-media'
                 check (bucket in ('website-media', 'private-files')),
  storage_path   text not null,
  file_name      text not null,
  mime_type      text not null,
  size_bytes     bigint not null check (size_bytes >= 0),
  width          int,
  height         int,
  duration_ms    int,
  alt_text       text,
  caption        text,
  checksum       text,
  source_url     text,
  uploaded_by    uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  unique (bucket, storage_path),
  unique (id, website_id),
  check (split_part(storage_path, '/', 1) = website_id::text),
  foreign key (folder_id, website_id) references public.media_folders (id, website_id) on delete set null (folder_id)
);

create index media_assets_website_idx on public.media_assets (website_id, created_at desc);
create index media_assets_folder_idx on public.media_assets (folder_id);
create index media_assets_checksum_idx on public.media_assets (website_id, checksum);

create trigger media_assets_set_updated_at
  before update on public.media_assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Formulieren
-- ---------------------------------------------------------------------
create table public.forms (
  id                   uuid primary key default gen_random_uuid(),
  website_id           uuid not null references public.websites (id) on delete cascade,
  key                  text not null check (key ~ '^[a-z][a-z0-9_\-]*$'),
  name                 text not null,
  description          text,
  is_active            boolean not null default true,
  success_message      text,
  redirect_path        text,
  notification_emails  text[] not null default '{}',
  spam_protection      jsonb not null default '{"honeypot": true, "rate_limit_per_hour": 10}'::jsonb,
  retention_days       int not null default 730 check (retention_days > 0),
  settings             jsonb not null default '{}'::jsonb,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  deleted_at           timestamptz,
  unique (website_id, key),
  unique (id, website_id)
);

create trigger forms_set_updated_at
  before update on public.forms
  for each row execute function public.set_updated_at();

create table public.form_fields (
  id           uuid primary key default gen_random_uuid(),
  website_id   uuid not null,
  form_id      uuid not null,
  name         text not null check (name ~ '^[a-z][a-z0-9_]*$'),
  label        text not null,
  field_type   text not null check (field_type in (
                 'text', 'email', 'tel', 'textarea', 'select', 'radio',
                 'checkbox', 'number', 'date', 'file', 'hidden', 'consent'
               )),
  is_required  boolean not null default false,
  placeholder  text,
  help_text    text,
  options      jsonb not null default '[]'::jsonb,
  validation   jsonb not null default '{}'::jsonb,
  position     int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (form_id, name),
  foreign key (form_id, website_id) references public.forms (id, website_id) on delete cascade
);

create index form_fields_form_position_idx on public.form_fields (form_id, position);

create trigger form_fields_set_updated_at
  before update on public.form_fields
  for each row execute function public.set_updated_at();

create table public.form_submissions (
  id              uuid primary key default gen_random_uuid(),
  website_id      uuid not null,
  form_id         uuid not null,
  status          text not null default 'new'
                  check (status in ('new', 'in_progress', 'handled', 'spam', 'archived')),
  data            jsonb not null,
  page_path       text,
  referrer        text,
  utm             jsonb not null default '{}'::jsonb,
  consent_given   boolean not null default false,
  ip_hash         text,
  user_agent      text,
  is_test         boolean not null default false,
  assigned_to     uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  unique (id, website_id),
  foreign key (form_id, website_id) references public.forms (id, website_id) on delete restrict
);

create index form_submissions_website_created_idx
  on public.form_submissions (website_id, created_at desc);
create index form_submissions_form_status_idx
  on public.form_submissions (form_id, status);
create index form_submissions_ip_hash_idx
  on public.form_submissions (form_id, ip_hash, created_at desc);

create trigger form_submissions_set_updated_at
  before update on public.form_submissions
  for each row execute function public.set_updated_at();

create table public.form_submission_events (
  id              uuid primary key default gen_random_uuid(),
  website_id      uuid not null,
  submission_id   uuid not null,
  event_type      text not null check (event_type in (
                    'received', 'notification_sent', 'notification_failed',
                    'integration_delivered', 'integration_failed',
                    'status_changed', 'note_added', 'assigned', 'exported'
                  )),
  payload         jsonb not null default '{}'::jsonb,
  actor_id        uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  foreign key (submission_id, website_id) references public.form_submissions (id, website_id) on delete cascade
);

create index form_submission_events_submission_idx
  on public.form_submission_events (submission_id, created_at);

-- ---------------------------------------------------------------------
-- Row Level Security
-- Formulierinzendingen van bezoekers lopen via een server-side route
-- (validatie, spamfilter, rate limiting) met de service role.
-- Er is daarom bewust geen insert-policy voor anon.
-- ---------------------------------------------------------------------
alter table public.media_folders          enable row level security;
alter table public.media_assets           enable row level security;
alter table public.forms                  enable row level security;
alter table public.form_fields            enable row level security;
alter table public.form_submissions       enable row level security;
alter table public.form_submission_events enable row level security;

-- Media
create policy media_folders_select on public.media_folders
  for select to authenticated using (public.has_website_permission(website_id, 'media.view'));
create policy media_folders_write on public.media_folders
  for all to authenticated
  using (public.has_website_permission(website_id, 'media.upload'))
  with check (public.has_website_permission(website_id, 'media.upload'));

create policy media_assets_select on public.media_assets
  for select to authenticated using (public.has_website_permission(website_id, 'media.view'));
create policy media_assets_insert on public.media_assets
  for insert to authenticated with check (public.has_website_permission(website_id, 'media.upload'));
create policy media_assets_update on public.media_assets
  for update to authenticated
  using (public.has_website_permission(website_id, 'media.upload'))
  with check (public.has_website_permission(website_id, 'media.upload'));
create policy media_assets_delete on public.media_assets
  for delete to authenticated using (public.has_website_permission(website_id, 'media.delete'));

create policy media_assets_public_select on public.media_assets
  for select to anon
  using (bucket = 'website-media' and deleted_at is null and public.is_public_website(website_id));

-- Formulieren
create policy forms_select on public.forms
  for select to authenticated using (public.has_website_permission(website_id, 'forms.view'));
create policy forms_write on public.forms
  for all to authenticated
  using (public.has_website_permission(website_id, 'forms.manage'))
  with check (public.has_website_permission(website_id, 'forms.manage'));

create policy form_fields_select on public.form_fields
  for select to authenticated using (public.has_website_permission(website_id, 'forms.view'));
create policy form_fields_write on public.form_fields
  for all to authenticated
  using (public.has_website_permission(website_id, 'forms.manage'))
  with check (public.has_website_permission(website_id, 'forms.manage'));

create policy forms_public_select on public.forms
  for select to anon
  using (is_active and deleted_at is null and public.is_public_website(website_id));
create policy form_fields_public_select on public.form_fields
  for select to anon
  using (public.is_public_website(website_id) and exists (
    select 1 from public.forms f
    where f.id = form_fields.form_id and f.is_active and f.deleted_at is null
  ));

-- Aanvragen
create policy form_submissions_select on public.form_submissions
  for select to authenticated
  using (deleted_at is null and public.has_website_permission(website_id, 'submissions.view'));
create policy form_submissions_update on public.form_submissions
  for update to authenticated
  using (public.has_website_permission(website_id, 'submissions.manage'))
  with check (public.has_website_permission(website_id, 'submissions.manage'));
create policy form_submissions_delete on public.form_submissions
  for delete to authenticated
  using (public.has_website_permission(website_id, 'submissions.manage'));

create policy form_submission_events_select on public.form_submission_events
  for select to authenticated
  using (public.has_website_permission(website_id, 'submissions.view'));
create policy form_submission_events_insert on public.form_submission_events
  for insert to authenticated
  with check (
    public.has_website_permission(website_id, 'submissions.manage')
    and actor_id = (select auth.uid())
  );

-- >>> migrations/0004_seo_operations.sql
-- =====================================================================
-- 0004: SEO, redirects, integraties, AI, publicatie, audit,
--       deployments, health checks, back-ups en migratiematrix
-- =====================================================================

-- ---------------------------------------------------------------------
-- SEO en redirects
-- ---------------------------------------------------------------------
create table public.seo_settings (
  id                uuid primary key default gen_random_uuid(),
  website_id        uuid not null references public.websites (id) on delete cascade,
  page_id           uuid,
  content_entry_id  uuid,
  meta_title        text,
  meta_description  text,
  canonical_url     text,
  robots            text not null default 'index,follow',
  og_title          text,
  og_description    text,
  og_image_path     text,
  structured_data   jsonb not null default '[]'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (num_nonnulls(page_id, content_entry_id) <= 1),
  foreign key (page_id, website_id) references public.pages (id, website_id) on delete cascade,
  foreign key (content_entry_id, website_id) references public.content_entries (id, website_id) on delete cascade
);

-- Eén record per pagina, per entry en één website-brede standaard
create unique index seo_settings_website_default_unique
  on public.seo_settings (website_id) where page_id is null and content_entry_id is null;
create unique index seo_settings_page_unique on public.seo_settings (page_id) where page_id is not null;
create unique index seo_settings_entry_unique on public.seo_settings (content_entry_id) where content_entry_id is not null;

create trigger seo_settings_set_updated_at
  before update on public.seo_settings
  for each row execute function public.set_updated_at();

create table public.redirects (
  id           uuid primary key default gen_random_uuid(),
  website_id   uuid not null references public.websites (id) on delete cascade,
  source_path  text not null check (source_path like '/%'),
  destination  text not null,
  status_code  int not null default 301 check (status_code in (301, 302, 307, 308, 410)),
  is_active    boolean not null default true,
  hit_count    bigint not null default 0,
  last_hit_at  timestamptz,
  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (website_id, source_path)
);

create trigger redirects_set_updated_at
  before update on public.redirects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Integraties
-- Geheimen (API keys, tokens) worden NIET in deze tabel opgeslagen,
-- alleen een verwijzing naar een server-side secret (secret_ref).
-- ---------------------------------------------------------------------
create table public.integration_settings (
  id             uuid primary key default gen_random_uuid(),
  website_id     uuid not null references public.websites (id) on delete cascade,
  provider       text not null,
  name           text not null,
  is_enabled     boolean not null default false,
  config         jsonb not null default '{}'::jsonb,
  secret_ref     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (website_id, provider, name),
  unique (id, website_id)
);

create trigger integration_settings_set_updated_at
  before update on public.integration_settings
  for each row execute function public.set_updated_at();

create table public.integration_delivery_logs (
  id               uuid primary key default gen_random_uuid(),
  website_id       uuid not null,
  integration_id   uuid not null,
  submission_id    uuid,
  status           text not null check (status in ('pending', 'success', 'failed', 'retrying')),
  attempt          int not null default 1,
  http_status      int,
  request_summary  jsonb not null default '{}'::jsonb,
  response_summary jsonb not null default '{}'::jsonb,
  error_message    text,
  next_retry_at    timestamptz,
  created_at       timestamptz not null default now(),
  foreign key (integration_id, website_id) references public.integration_settings (id, website_id) on delete cascade,
  foreign key (submission_id, website_id) references public.form_submissions (id, website_id) on delete set null (submission_id)
);

create index integration_delivery_logs_website_idx
  on public.integration_delivery_logs (website_id, created_at desc);
create index integration_delivery_logs_retry_idx
  on public.integration_delivery_logs (next_retry_at) where status = 'retrying';

-- ---------------------------------------------------------------------
-- Publicatie-events
-- ---------------------------------------------------------------------
create table public.publishing_events (
  id                uuid primary key default gen_random_uuid(),
  website_id        uuid not null references public.websites (id) on delete cascade,
  page_id           uuid,
  content_entry_id  uuid,
  page_version_id   uuid,
  action            text not null check (action in (
                      'submitted_for_review', 'approved', 'rejected',
                      'scheduled', 'published', 'unpublished', 'rolled_back'
                    )),
  note              text,
  actor_id          uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  foreign key (page_id, website_id) references public.pages (id, website_id) on delete cascade,
  foreign key (content_entry_id, website_id) references public.content_entries (id, website_id) on delete cascade,
  foreign key (page_version_id, website_id) references public.page_versions (id, website_id) on delete set null (page_version_id)
);

create index publishing_events_website_idx on public.publishing_events (website_id, created_at desc);

-- ---------------------------------------------------------------------
-- AI
-- AI-suggesties wijzigen nooit automatisch content: ze moeten worden
-- goedgekeurd (status accepted) door een gebruiker.
-- ---------------------------------------------------------------------
create table public.ai_jobs (
  id              uuid primary key default gen_random_uuid(),
  website_id      uuid not null references public.websites (id) on delete cascade,
  job_type        text not null,
  status          text not null default 'queued'
                  check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  model           text,
  input           jsonb not null default '{}'::jsonb,
  output          jsonb,
  input_tokens    int,
  output_tokens   int,
  cost_cents      numeric(12, 4),
  error_message   text,
  requested_by    uuid references public.profiles (id) on delete set null,
  started_at      timestamptz,
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  unique (id, website_id)
);

create index ai_jobs_website_idx on public.ai_jobs (website_id, created_at desc);

create table public.ai_suggestions (
  id               uuid primary key default gen_random_uuid(),
  website_id       uuid not null,
  ai_job_id        uuid,
  target_table     text not null,
  target_id        uuid not null,
  target_field     text,
  current_value    jsonb,
  suggested_value  jsonb not null,
  rationale        text,
  status           text not null default 'pending'
                   check (status in ('pending', 'accepted', 'rejected', 'superseded')),
  reviewed_by      uuid references public.profiles (id) on delete set null,
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now(),
  foreign key (ai_job_id, website_id) references public.ai_jobs (id, website_id) on delete set null (ai_job_id)
);

create index ai_suggestions_target_idx on public.ai_suggestions (website_id, target_table, target_id);

-- ---------------------------------------------------------------------
-- Auditlogs (alleen toevoegen, nooit wijzigen)
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id               bigint generated always as identity primary key,
  organization_id  uuid references public.organizations (id) on delete set null,
  website_id       uuid references public.websites (id) on delete set null,
  actor_id         uuid references public.profiles (id) on delete set null,
  action           text not null,
  table_name       text,
  record_id        text,
  old_data         jsonb,
  new_data         jsonb,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);

create index audit_logs_website_idx on public.audit_logs (website_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_record_idx on public.audit_logs (table_name, record_id);

-- ---------------------------------------------------------------------
-- Deployments, health checks en back-ups
-- ---------------------------------------------------------------------
create table public.deployment_records (
  id               uuid primary key default gen_random_uuid(),
  website_id       uuid not null references public.websites (id) on delete cascade,
  provider         text not null default 'vercel',
  external_id      text,
  environment      text not null check (environment in ('development', 'preview', 'production')),
  status           text not null check (status in ('queued', 'building', 'ready', 'error', 'cancelled', 'rolled_back')),
  url              text,
  git_ref          text,
  git_commit_sha   text,
  triggered_by     uuid references public.profiles (id) on delete set null,
  started_at       timestamptz,
  finished_at      timestamptz,
  created_at       timestamptz not null default now(),
  unique (provider, external_id)
);

create index deployment_records_website_idx on public.deployment_records (website_id, created_at desc);

create table public.website_health_checks (
  id             uuid primary key default gen_random_uuid(),
  website_id     uuid not null references public.websites (id) on delete cascade,
  check_type     text not null check (check_type in (
                   'uptime', 'ssl', 'dns', 'performance', 'accessibility',
                   'seo', 'broken_links', 'forms', 'security_headers'
                 )),
  status         text not null check (status in ('ok', 'warning', 'critical', 'unknown')),
  score          numeric(5, 2),
  details        jsonb not null default '{}'::jsonb,
  checked_url    text,
  checked_at     timestamptz not null default now()
);

create index website_health_checks_website_idx
  on public.website_health_checks (website_id, check_type, checked_at desc);

create table public.backup_records (
  id             uuid primary key default gen_random_uuid(),
  website_id     uuid references public.websites (id) on delete set null,
  backup_type    text not null check (backup_type in ('database', 'media', 'content_export', 'full')),
  status         text not null check (status in ('running', 'completed', 'failed', 'restored')),
  storage_path   text,
  size_bytes     bigint,
  checksum       text,
  note           text,
  created_by     uuid references public.profiles (id) on delete set null,
  started_at     timestamptz not null default now(),
  completed_at   timestamptz
);

create index backup_records_website_idx on public.backup_records (website_id, started_at desc);

-- ---------------------------------------------------------------------
-- Migratiematrix (één record per gevonden bron-URL)
-- ---------------------------------------------------------------------
create table public.migration_records (
  id                      uuid primary key default gen_random_uuid(),
  website_id              uuid not null references public.websites (id) on delete cascade,
  original_url            text not null,
  new_url                 text,
  http_status             int,
  url_category            text check (url_category in (
                            'public_indexable', 'public_noindex', 'restricted',
                            'functional', 'redirect', 'wordpress_technical',
                            'external', 'broken'
                          )),
  page_type               text,
  title                   text,
  h1                      text,
  meta_title              text,
  meta_description        text,
  canonical               text,
  robots                  text,
  structured_data         jsonb not null default '[]'::jsonb,
  main_content            text,
  content_hash            text,
  images                  jsonb not null default '[]'::jsonb,
  videos                  jsonb not null default '[]'::jsonb,
  downloads               jsonb not null default '[]'::jsonb,
  internal_links          jsonb not null default '[]'::jsonb,
  external_links          jsonb not null default '[]'::jsonb,
  forms                   jsonb not null default '[]'::jsonb,
  interactive_elements    jsonb not null default '[]'::jsonb,
  tracking_events         jsonb not null default '[]'::jsonb,
  screenshots             jsonb not null default '{}'::jsonb,
  new_design_ref          text,
  replacement_strategy    text,
  migration_status        text not null default 'discovered' check (migration_status in (
                            'discovered', 'inventoried', 'in_progress', 'migrated',
                            'verified', 'redirected', 'excluded', 'blocked'
                          )),
  functional_test_status  text not null default 'not_tested'
                          check (functional_test_status in ('not_tested', 'passed', 'failed', 'not_applicable')),
  visual_test_status      text not null default 'not_tested'
                          check (visual_test_status in ('not_tested', 'passed', 'failed', 'not_applicable')),
  seo_test_status         text not null default 'not_tested'
                          check (seo_test_status in ('not_tested', 'passed', 'failed', 'not_applicable')),
  content_match           boolean,
  known_deviations        text,
  brand_corrections       jsonb not null default '[]'::jsonb,
  page_id                 uuid,
  content_entry_id        uuid,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (website_id, original_url),
  foreign key (page_id, website_id) references public.pages (id, website_id) on delete set null (page_id),
  foreign key (content_entry_id, website_id) references public.content_entries (id, website_id) on delete set null (content_entry_id)
);

create index migration_records_status_idx on public.migration_records (website_id, migration_status);

create trigger migration_records_set_updated_at
  before update on public.migration_records
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.seo_settings              enable row level security;
alter table public.redirects                 enable row level security;
alter table public.integration_settings      enable row level security;
alter table public.integration_delivery_logs enable row level security;
alter table public.publishing_events         enable row level security;
alter table public.ai_jobs                   enable row level security;
alter table public.ai_suggestions            enable row level security;
alter table public.audit_logs                enable row level security;
alter table public.deployment_records        enable row level security;
alter table public.website_health_checks     enable row level security;
alter table public.backup_records            enable row level security;
alter table public.migration_records         enable row level security;

-- SEO en redirects
create policy seo_settings_select on public.seo_settings
  for select to authenticated using (public.has_website_permission(website_id, 'content.view'));
create policy seo_settings_write on public.seo_settings
  for all to authenticated
  using (public.has_website_permission(website_id, 'seo.manage'))
  with check (public.has_website_permission(website_id, 'seo.manage'));
create policy seo_settings_public_select on public.seo_settings
  for select to anon using (public.is_public_website(website_id));

create policy redirects_select on public.redirects
  for select to authenticated using (public.has_website_permission(website_id, 'content.view'));
create policy redirects_write on public.redirects
  for all to authenticated
  using (public.has_website_permission(website_id, 'redirects.manage'))
  with check (public.has_website_permission(website_id, 'redirects.manage'));
create policy redirects_public_select on public.redirects
  for select to anon using (is_active and public.is_public_website(website_id));

-- Integraties
create policy integration_settings_select on public.integration_settings
  for select to authenticated using (public.has_website_permission(website_id, 'integrations.manage'));
create policy integration_settings_write on public.integration_settings
  for all to authenticated
  using (public.has_website_permission(website_id, 'integrations.manage'))
  with check (public.has_website_permission(website_id, 'integrations.manage'));

create policy integration_delivery_logs_select on public.integration_delivery_logs
  for select to authenticated
  using (
    public.has_website_permission(website_id, 'integrations.manage')
    or public.has_website_permission(website_id, 'submissions.view')
  );

-- Publicatie-events: iedereen met content.view leest, schrijven via server/trigger
create policy publishing_events_select on public.publishing_events
  for select to authenticated using (public.has_website_permission(website_id, 'content.view'));
create policy publishing_events_insert on public.publishing_events
  for insert to authenticated
  with check (
    public.has_website_permission(website_id, 'content.edit')
    and actor_id = (select auth.uid())
  );

-- AI
create policy ai_jobs_select on public.ai_jobs
  for select to authenticated using (public.has_website_permission(website_id, 'ai.use'));
create policy ai_jobs_insert on public.ai_jobs
  for insert to authenticated
  with check (
    public.has_website_permission(website_id, 'ai.use')
    and requested_by = (select auth.uid())
  );

create policy ai_suggestions_select on public.ai_suggestions
  for select to authenticated using (public.has_website_permission(website_id, 'ai.use'));
create policy ai_suggestions_review on public.ai_suggestions
  for update to authenticated
  using (public.has_website_permission(website_id, 'content.edit'))
  with check (public.has_website_permission(website_id, 'content.edit'));

-- Auditlogs: alleen lezen. Schrijven gebeurt via triggers (security definer).
create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using (
    public.is_super_admin()
    or (website_id is not null and public.has_website_permission(website_id, 'audit.view'))
  );

-- Deployments, health en back-ups
create policy deployment_records_select on public.deployment_records
  for select to authenticated using (public.has_website_permission(website_id, 'deployments.view'));
create policy deployment_records_write on public.deployment_records
  for all to authenticated
  using (public.has_website_permission(website_id, 'deployments.manage'))
  with check (public.has_website_permission(website_id, 'deployments.manage'));

create policy website_health_checks_select on public.website_health_checks
  for select to authenticated using (public.has_website_permission(website_id, 'deployments.view'));

create policy backup_records_select on public.backup_records
  for select to authenticated
  using (
    public.is_super_admin()
    or (website_id is not null and public.has_website_permission(website_id, 'deployments.view'))
  );

-- Migratiematrix: alleen GrowSocial-beheerders
create policy migration_records_select on public.migration_records
  for select to authenticated using (public.has_website_permission(website_id, 'deployments.manage'));
create policy migration_records_write on public.migration_records
  for all to authenticated
  using (public.has_website_permission(website_id, 'deployments.manage'))
  with check (public.has_website_permission(website_id, 'deployments.manage'));

-- >>> migrations/0005_storage_audit.sql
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

-- >>> migrations/0006_seed_roles_probouws.sql
-- =====================================================================
-- 0006: Rollen, rechten, GrowSocial en Probouws als eerste website
-- Veilig om opnieuw uit te voeren (idempotent).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Rollen
-- ---------------------------------------------------------------------
insert into public.roles (key, name, description, sort_order) values
  ('website_manager',     'GrowSocial Website Manager', 'Toegang tot specifiek toegewezen klantwebsites.', 10),
  ('client_admin',        'Klantbeheerder',             'Toegang tot de eigen website, gebruikers en instellingen waarvoor toestemming bestaat.', 20),
  ('publisher',           'Publisher',                  'Toegang tot het beoordelen en publiceren van content.', 30),
  ('content_editor',      'Content Editor',             'Toegang tot content, media en concepten.', 40),
  ('submissions_manager', 'Aanvragenbeheerder',         'Toegang tot relevante aanvragen en formulieren.', 50),
  ('viewer',              'Viewer',                     'Alleen leesrechten voor toegewezen onderdelen.', 60)
on conflict (key) do update
  set name = excluded.name, description = excluded.description, sort_order = excluded.sort_order;

-- GrowSocial Super Admin is geen websiterol maar profiles.is_super_admin.

-- ---------------------------------------------------------------------
-- Rechten
-- ---------------------------------------------------------------------
insert into public.permissions (key, description) values
  ('website.view',            'Website bekijken in de beheeromgeving'),
  ('website.manage_settings', 'Website-instellingen en branding beheren'),
  ('website.manage_users',    'Gebruikers uitnodigen, rollen toewijzen en toegang intrekken'),
  ('content.view',            'Pagina''s en content bekijken'),
  ('content.edit',            'Concepten maken en bewerken'),
  ('content.publish',         'Content beoordelen, publiceren en terugdraaien'),
  ('media.view',              'Mediabibliotheek bekijken'),
  ('media.upload',            'Media uploaden en bewerken'),
  ('media.delete',            'Media verwijderen'),
  ('forms.view',              'Formulieren bekijken'),
  ('forms.manage',            'Formulieren en velden beheren'),
  ('submissions.view',        'Aanvragen bekijken'),
  ('submissions.manage',      'Aanvragen behandelen, toewijzen en exporteren'),
  ('seo.manage',              'SEO-instellingen beheren'),
  ('redirects.manage',        'Redirects beheren'),
  ('integrations.manage',     'Integraties configureren'),
  ('ai.use',                  'AI-functies gebruiken binnen het budget'),
  ('audit.view',              'Auditlogs bekijken'),
  ('deployments.view',        'Deployment-, health- en back-upstatus bekijken'),
  ('deployments.manage',      'Domeinen, deployments en migratie beheren')
on conflict (key) do update set description = excluded.description;

-- ---------------------------------------------------------------------
-- Rol-rechtkoppelingen
-- ---------------------------------------------------------------------
delete from public.role_permissions
where role_key in ('website_manager', 'client_admin', 'publisher', 'content_editor', 'submissions_manager', 'viewer');

insert into public.role_permissions (role_key, permission_key)
select 'website_manager', key from public.permissions;

insert into public.role_permissions (role_key, permission_key)
select 'client_admin', unnest(array[
  'website.view', 'website.manage_settings', 'website.manage_users',
  'content.view', 'content.edit', 'content.publish',
  'media.view', 'media.upload', 'media.delete',
  'forms.view', 'forms.manage', 'submissions.view', 'submissions.manage',
  'seo.manage', 'redirects.manage', 'ai.use', 'audit.view', 'deployments.view'
]);

insert into public.role_permissions (role_key, permission_key)
select 'publisher', unnest(array[
  'website.view', 'content.view', 'content.edit', 'content.publish',
  'media.view', 'media.upload', 'media.delete',
  'forms.view', 'seo.manage', 'redirects.manage', 'ai.use'
]);

insert into public.role_permissions (role_key, permission_key)
select 'content_editor', unnest(array[
  'website.view', 'content.view', 'content.edit',
  'media.view', 'media.upload', 'forms.view', 'ai.use'
]);

insert into public.role_permissions (role_key, permission_key)
select 'submissions_manager', unnest(array[
  'website.view', 'forms.view', 'submissions.view', 'submissions.manage'
]);

insert into public.role_permissions (role_key, permission_key)
select 'viewer', unnest(array[
  'website.view', 'content.view', 'media.view', 'forms.view'
]);

-- ---------------------------------------------------------------------
-- Organisaties en de Probouws website
-- ---------------------------------------------------------------------
insert into public.organizations (name, slug, kind) values
  ('GrowSocial', 'growsocial', 'agency'),
  ('Probouws',   'probouws',   'client')
on conflict (slug) do update set name = excluded.name, kind = excluded.kind;

insert into public.websites (organization_id, name, slug, studio_name, status, environment)
select o.id, 'Probouws', 'probouws', 'Probouws Studio', 'development', 'development'
from public.organizations o
where o.slug = 'probouws'
on conflict (slug) do nothing;

insert into public.website_domains (website_id, domain, is_primary, environment)
select w.id, 'probouws.nl', true, 'production'
from public.websites w where w.slug = 'probouws'
on conflict (domain) do nothing;

insert into public.website_settings (website_id, default_locale, timezone, enabled_modules)
select w.id, 'nl-NL', 'Europe/Amsterdam',
       array['pages', 'news', 'references', 'industries', 'modules', 'faq', 'forms', 'seo', 'redirects', 'media']
from public.websites w where w.slug = 'probouws'
on conflict (website_id) do nothing;

insert into public.branding_settings (website_id)
select w.id from public.websites w where w.slug = 'probouws'
on conflict (website_id) do nothing;

insert into public.seo_settings (website_id, robots)
select w.id, 'noindex,nofollow'
from public.websites w
where w.slug = 'probouws'
  and not exists (
    select 1 from public.seo_settings s
    where s.website_id = w.id and s.page_id is null and s.content_entry_id is null
  );

insert into public.navigation_menus (website_id, key, name)
select w.id, m.key, m.name
from public.websites w
cross join (values ('main', 'Hoofdmenu'), ('footer', 'Footer')) as m (key, name)
where w.slug = 'probouws'
on conflict (website_id, key) do nothing;

insert into public.content_types (website_id, key, name, route_prefix)
select w.id, c.key, c.name, c.route_prefix
from public.websites w
cross join (values
  ('news',       'Nieuws',        '/nieuws'),
  ('reference',  'Referenties',   '/referenties'),
  ('industry',   'Branches',      '/branches'),
  ('module',     'Modules',       '/software'),
  ('faq',        'Veelgestelde vragen', null)
) as c (key, name, route_prefix)
where w.slug = 'probouws'
on conflict (website_id, key) do nothing;
