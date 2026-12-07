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
