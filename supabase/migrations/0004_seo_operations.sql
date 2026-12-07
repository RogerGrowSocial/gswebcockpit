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
