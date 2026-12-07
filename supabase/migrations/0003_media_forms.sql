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
