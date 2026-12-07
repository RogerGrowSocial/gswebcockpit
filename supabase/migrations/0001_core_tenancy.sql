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
