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
