-- Permisos por sección para administradores y registro de actividad.
-- Requiere 0001 y 0002. Se puede correr varias veces sin error.
begin;

-- ============ PERMISOS ============
-- Secciones: aprobaciones, directorio, clasificados, blog, eventos, galeria,
-- anuncios, soporte, contacto. La cuenta principal ('super') las tiene todas.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'admin_permissions'
  ) then
    alter table public.profiles add column admin_permissions text[] not null default '{}';
    -- Quien ya era administrador limitado conserva lo que podía hacer.
    update public.profiles set admin_permissions = '{aprobaciones,blog,soporte,contacto}' where admin_role = 'limitado';
  end if;
end;
$$;
alter table public.admin_invites add column if not exists permissions text[] not null default '{}';

alter table public.profiles drop constraint if exists profiles_admin_permissions_validos;
alter table public.profiles add constraint profiles_admin_permissions_validos
  check (admin_permissions <@ '{aprobaciones,directorio,clasificados,blog,eventos,galeria,anuncios,soporte,contacto}'::text[]);
alter table public.admin_invites drop constraint if exists admin_invites_permissions_validos;
alter table public.admin_invites add constraint admin_invites_permissions_validos
  check (permissions <@ '{aprobaciones,directorio,clasificados,blog,eventos,galeria,anuncios,soporte,contacto}'::text[]);

create or replace function public.has_admin_permission(permission text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and (admin_role = 'super' or (admin_role = 'limitado' and permission = any (admin_permissions)))
  );
$$;

-- Nadie puede darse permisos a sí mismo (amplía la protección de 0002).
create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null
    and (new.id, new.email, new.admin_role, new.admin_permissions)
      is distinct from (old.id, old.email, old.admin_role, old.admin_permissions)
    and not public.is_super_admin(auth.uid())
  then
    raise exception 'No tienes permiso para cambiar el rol, los permisos o el correo de un perfil' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- ============ REGISTRO DE ACTIVIDAD ============
create table if not exists public.admin_activity (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null,
  -- Copia del nombre y correo: el registro debe entenderse aunque se borre la cuenta.
  actor_name text not null,
  actor_email text not null,
  section text not null,
  action text not null,
  item_id text not null,
  item_name text not null,
  changed text[] not null default '{}'
);
create index if not exists admin_activity_actor_idx on public.admin_activity (actor_id, id desc);

alter table public.admin_activity enable row level security;
-- Solo lectura, y solo para la cuenta principal. Lo escriben los triggers.
revoke insert, update, delete, truncate on public.admin_activity from anon, authenticated;
drop policy if exists "admin_activity: solo super admin lee" on public.admin_activity;
create policy "admin_activity: solo super admin lee" on public.admin_activity
  for select to authenticated using (public.is_super_admin(auth.uid()));

-- Uso: execute function log_admin_activity('<sección>')
create or replace function public.log_admin_activity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor public.profiles;
  before jsonb := case when tg_op = 'INSERT' then '{}' else to_jsonb(old) end;
  after jsonb := case when tg_op = 'DELETE' then '{}' else to_jsonb(new) end;
  item jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  changed_fields text[] := '{}';
  what text;
begin
  select * into actor from public.profiles where id = auth.uid() and admin_role <> 'none';
  if not found then return null; end if;

  if tg_op = 'INSERT' then
    -- 'crear_publicado': lo dio de alta desde el panel, ya visible en el sitio.
    what := case
      when tg_table_name = 'admin_invites' then 'invitar'
      when item->>'status' = 'aprobado' then 'crear_publicado'
      else 'crear'
    end;
  elsif tg_op = 'DELETE' then
    what := 'eliminar';
  else
    -- Campos que cambian solos o no dicen nada del trabajo de la persona.
    select coalesce(array_agg(key order by key), '{}') into changed_fields
    from jsonb_each(after)
    where value is distinct from before->key
      and key not in ('rating', 'review_count', 'views', 'owner_id', 'updated_at', 'read', 'ad_placement_id');
    if changed_fields = '{}' then return null; end if;

    what := case
      when tg_table_name = 'profiles' then
        case when before->>'admin_role' = 'none' then 'dar_acceso' when after->>'admin_role' = 'none' then 'quitar_acceso' else 'cambiar_permisos' end
      when tg_table_name = 'chat_conversations' then
        case when after->'messages'->-1->>'from' = 'admin' then 'responder' end
      when changed_fields = '{status}' then
        case after->>'status' when 'aprobado' then 'aprobar' when 'rechazado' then 'rechazar' when 'archivado' then 'archivar' else 'editar' end
      when changed_fields = '{featured}' then case when (after->>'featured')::boolean then 'destacar' else 'quitar_destacado' end
      when changed_fields = '{published}' then case when (after->>'published')::boolean then 'publicar' else 'ocultar' end
      when changed_fields = '{active}' then case when (after->>'active')::boolean then 'publicar' else 'ocultar' end
      else 'editar'
    end;
    if what is null then return null; end if;
  end if;

  insert into public.admin_activity (actor_id, actor_name, actor_email, section, action, item_id, item_name, changed)
  values (
    actor.id, coalesce(nullif(actor.full_name, ''), actor.email), actor.email, tg_argv[0], what,
    coalesce(item->>'id', item->>'email', ''),
    coalesce(nullif(item->>'name', ''), nullif(item->>'title', ''), nullif(item->>'listing_name', ''), nullif(item->>'visitor_name', ''),
             nullif(item->>'first_name', ''), nullif(item->>'caption', ''), item->>'email', 'Sin nombre'),
    changed_fields
  );
  return null;
end;
$$;

do $$
declare
  t record;
begin
  for t in select * from (values
    ('businesses', 'directorio', 'insert or update or delete'),
    ('events', 'eventos', 'insert or update or delete'),
    ('classifieds', 'clasificados', 'insert or update or delete'),
    ('blog_posts', 'blog', 'insert or update or delete'),
    ('gallery_photos', 'galeria', 'insert or update or delete'),
    ('ad_placements', 'anuncios', 'insert or update or delete'),
    ('ad_orders', 'anuncios', 'update'),
    ('contact_messages', 'contacto', 'delete'),
    ('chat_conversations', 'soporte', 'update of messages'),
    ('admin_invites', 'administradores', 'insert')
  ) as v (table_name, section, events) loop
    execute format('drop trigger if exists log_admin_activity on public.%I', t.table_name);
    execute format('create trigger log_admin_activity after %s on public.%I for each row execute function public.log_admin_activity(%L)', t.events, t.table_name, t.section);
  end loop;
end;
$$;
drop trigger if exists log_admin_activity on public.profiles;
create trigger log_admin_activity after update on public.profiles
  for each row when ((old.admin_role, old.admin_permissions) is distinct from (new.admin_role, new.admin_permissions))
  execute function public.log_admin_activity('administradores');

-- ============ QUÉ PUEDE CAMBIAR CADA QUIEN EN UNA PUBLICACIÓN ============
-- RLS decide a qué filas se entra; esto decide qué columnas se pueden tocar.
-- Sin él, un dueño podría aprobar o destacar su propia publicación.
-- Uso: execute function guard_listing('<sección>')
create or replace function public.guard_listing()
returns trigger language plpgsql set search_path = public as $$
declare
  moderated constant text[] := '{status,featured,rating,review_count,views,owner_id,id,created_at}';
  changed_fields text[];
  allowed boolean;
begin
  -- Solo aplica a peticiones directas de usuarios: no a la clave secreta, al
  -- SQL Editor ni a funciones internas como recalc_business_rating().
  if current_user <> 'authenticated' or public.has_admin_permission(tg_argv[0]) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    return jsonb_populate_record(new, '{"status": "pendiente", "featured": false, "rating": 0, "review_count": 0, "views": 0}');
  end if;

  select coalesce(array_agg(n.key), '{}') into changed_fields
  from jsonb_each(to_jsonb(new)) n
  where n.value is distinct from to_jsonb(old)->n.key;

  allowed := changed_fields = '{}'
    or (old.owner_id = auth.uid() and not changed_fields && moderated)
    or (changed_fields = '{status}' and public.has_admin_permission('aprobaciones'))
    or (tg_argv[0] = 'eventos' and changed_fields = '{featured}' and public.has_admin_permission('anuncios'));
  if not allowed then
    raise exception 'No tienes permiso para hacer este cambio' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_listing on public.businesses;
create trigger guard_listing before insert or update on public.businesses for each row execute function public.guard_listing('directorio');
drop trigger if exists guard_listing on public.events;
create trigger guard_listing before insert or update on public.events for each row execute function public.guard_listing('eventos');
drop trigger if exists guard_listing on public.classifieds;
create trigger guard_listing before insert or update on public.classifieds for each row execute function public.guard_listing('clasificados');

-- ============ ACCESO A CADA SECCIÓN (reemplaza is_admin) ============
alter policy "businesses: lectura pública de aprobados" on public.businesses
  using (status = 'aprobado' or owner_id = auth.uid() or public.has_admin_permission('directorio') or public.has_admin_permission('aprobaciones'));
alter policy "businesses: dueño edita el suyo, admin edita cualquiera" on public.businesses
  using (owner_id = auth.uid() or public.has_admin_permission('directorio') or public.has_admin_permission('aprobaciones'));
alter policy "businesses: dueño o admin elimina" on public.businesses
  using (owner_id = auth.uid() or public.has_admin_permission('directorio'));
alter policy "reviews: autor o admin elimina" on public.reviews
  using (author_id = auth.uid() or public.has_admin_permission('directorio'));

alter policy "classifieds: lectura pública de aprobados" on public.classifieds
  using (status = 'aprobado' or owner_id = auth.uid() or public.has_admin_permission('clasificados') or public.has_admin_permission('aprobaciones'));
alter policy "classifieds: dueño edita el suyo, admin edita cualquiera" on public.classifieds
  using (owner_id = auth.uid() or public.has_admin_permission('clasificados') or public.has_admin_permission('aprobaciones'));
alter policy "classifieds: dueño o admin elimina" on public.classifieds
  using (owner_id = auth.uid() or public.has_admin_permission('clasificados'));

-- 'anuncios' entra a eventos porque el paquete G consiste en destacar uno.
alter policy "events: lectura pública de aprobados" on public.events
  using (status = 'aprobado' or owner_id = auth.uid() or public.has_admin_permission('eventos') or public.has_admin_permission('aprobaciones') or public.has_admin_permission('anuncios'));
alter policy "events: dueño edita el suyo, admin edita cualquiera" on public.events
  using (owner_id = auth.uid() or public.has_admin_permission('eventos') or public.has_admin_permission('aprobaciones') or public.has_admin_permission('anuncios'));
alter policy "events: dueño o admin elimina" on public.events
  using (owner_id = auth.uid() or public.has_admin_permission('eventos'));

alter policy "blog: lectura pública de publicados" on public.blog_posts
  using (published = true or public.has_admin_permission('blog'));
alter policy "blog: solo administradores publican" on public.blog_posts
  using (public.has_admin_permission('blog')) with check (public.has_admin_permission('blog'));

alter policy "gallery_photos: lectura pública de aprobadas" on public.gallery_photos
  using (status = 'aprobado' or public.has_admin_permission('galeria'));
alter policy "gallery_photos: solo administradores suben/editan/eliminan" on public.gallery_photos
  using (public.has_admin_permission('galeria')) with check (public.has_admin_permission('galeria'));

-- Las imágenes del blog viven en la carpeta blog/ del bucket de la galería.
alter policy "gallery bucket: solo administradores suben" on storage.objects
  with check (bucket_id = 'gallery' and (public.has_admin_permission('galeria') or ((storage.foldername(name))[1] = 'blog' and public.has_admin_permission('blog'))));
alter policy "gallery bucket: solo administradores eliminan" on storage.objects
  using (bucket_id = 'gallery' and (public.has_admin_permission('galeria') or ((storage.foldername(name))[1] = 'blog' and public.has_admin_permission('blog'))));
alter policy "ads bucket: solo administradores suben" on storage.objects
  with check (bucket_id = 'ads' and public.has_admin_permission('anuncios'));
alter policy "ads bucket: solo administradores borran" on storage.objects
  using (bucket_id = 'ads' and public.has_admin_permission('anuncios'));

alter policy "chats: dueño o admin ve el chat" on public.chats
  using (user_id = auth.uid() or public.has_admin_permission('soporte'));
alter policy "chat_messages: dueño o admin lee/escribe" on public.chat_messages
  using (exists (select 1 from public.chats where chats.id = chat_messages.chat_id and (chats.user_id = auth.uid() or public.has_admin_permission('soporte'))));
alter policy "chat_conversations: solo admin lee" on public.chat_conversations using (public.has_admin_permission('soporte'));
alter policy "chat_conversations: solo admin elimina" on public.chat_conversations using (public.has_admin_permission('soporte'));

alter policy "contact_messages: solo admin lee" on public.contact_messages using (public.has_admin_permission('contacto'));
alter policy "contact_messages: solo admin edita" on public.contact_messages
  using (public.has_admin_permission('contacto')) with check (public.has_admin_permission('contacto'));
alter policy "contact_messages: solo admin elimina" on public.contact_messages using (public.has_admin_permission('contacto'));

-- Los correos del newsletter quedan solo para la cuenta principal.
alter policy "newsletter_subscribers: solo admin lee" on public.newsletter_subscribers using (public.is_super_admin(auth.uid()));
alter policy "newsletter_subscribers: solo admin elimina" on public.newsletter_subscribers using (public.is_super_admin(auth.uid()));

alter policy "ad_placements: solo admin lee todo" on public.ad_placements using (public.has_admin_permission('anuncios'));
alter policy "ad_placements: solo admin inserta" on public.ad_placements with check (public.has_admin_permission('anuncios'));
alter policy "ad_placements: solo admin actualiza" on public.ad_placements
  using (public.has_admin_permission('anuncios')) with check (public.has_admin_permission('anuncios'));
alter policy "ad_placements: solo admin elimina" on public.ad_placements using (public.has_admin_permission('anuncios'));
alter policy "ad_orders: dueño ve las suyas, admin ve todas" on public.ad_orders
  using (owner_id = auth.uid() or public.has_admin_permission('anuncios'));
alter policy "ad_orders: solo admin actualiza" on public.ad_orders
  using (public.has_admin_permission('anuncios')) with check (public.has_admin_permission('anuncios'));

-- ============ INVITAR Y QUITAR ADMINISTRADORES ============
-- Aplica la invitación solo cuando la persona ya confirmó que el correo es
-- suyo. Antes bastaba con registrarse con el correo de alguien más.
create or replace function public.apply_admin_access(uid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  mail text;
  invite public.admin_invites;
begin
  select lower(email) into mail from auth.users where id = uid and email_confirmed_at is not null;
  if mail is null then return; end if;

  if mail = 'visit.sancarlos.son@gmail.com' then
    update public.profiles set admin_role = 'super' where id = uid and admin_role <> 'super';
    return;
  end if;

  delete from public.admin_invites where lower(email) = mail returning * into invite;
  if found then
    update public.profiles set admin_role = 'limitado', admin_permissions = invite.permissions where id = uid;
  end if;
end;
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  perform public.apply_admin_access(new.id);
  return new;
end;
$$;

create or replace function public.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.apply_admin_access(new.id);
  return new;
end;
$$;
drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_user_confirmed();

-- Si la persona ya tiene cuenta recibe el acceso al momento; si no, al registrarse.
create or replace function public.invite_admin(invite_email text, invite_permissions text[])
returns void language plpgsql security definer set search_path = public as $$
declare
  mail text := lower(trim(invite_email));
  uid uuid;
begin
  if not public.is_super_admin(auth.uid()) then
    raise exception 'Solo la cuenta principal puede invitar administradores' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where lower(email) = mail and admin_role <> 'none') then
    raise exception 'Ya existe un administrador con ese correo';
  end if;
  insert into public.admin_invites (email, permissions, invited_by) values (mail, invite_permissions, auth.uid())
    on conflict (email) do update set permissions = excluded.permissions;
  for uid in select id from auth.users where lower(email) = mail loop
    perform public.apply_admin_access(uid);
  end loop;
end;
$$;

-- Quita el acceso y pasa a la cuenta principal lo que la persona dio de alta
-- desde el panel; si no, como dueña seguiría pudiendo editarlo o borrarlo. Lo
-- que haya registrado como usuario normal (su propio negocio) sigue siendo suyo.
create or replace function public.revoke_admin(target uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then
    raise exception 'Solo la cuenta principal puede quitar administradores' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = target and admin_role = 'limitado') then
    raise exception 'Esa cuenta no es un administrador limitado';
  end if;

  update public.businesses set owner_id = auth.uid() where owner_id = target and id::text in
    (select item_id from public.admin_activity where actor_id = target and section = 'directorio' and action = 'crear_publicado');
  update public.events set owner_id = auth.uid() where owner_id = target and id::text in
    (select item_id from public.admin_activity where actor_id = target and section = 'eventos' and action = 'crear_publicado');
  update public.classifieds set owner_id = auth.uid() where owner_id = target and id::text in
    (select item_id from public.admin_activity where actor_id = target and section = 'clasificados' and action = 'crear_publicado');

  update public.profiles set admin_role = 'none', admin_permissions = '{}' where id = target;
end;
$$;

revoke execute on function public.apply_admin_access(uuid) from public, anon, authenticated;
revoke execute on function public.invite_admin(text, text[]), public.revoke_admin(uuid) from public, anon;
grant execute on function public.invite_admin(text, text[]), public.revoke_admin(uuid) to authenticated;

commit;
