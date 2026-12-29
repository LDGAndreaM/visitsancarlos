-- La política "cada quien edita su propio perfil" permite cambiar CUALQUIER
-- columna de la fila propia, incluidas admin_role (volverse administrador) y
-- email (is_super_admin() lo usa para reconocer al admin principal). RLS no
-- distingue columnas, así que lo impedimos con un trigger.
--
-- auth.uid() es null en el SQL Editor y con la clave secreta: ahí sí se permite.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null
    and (new.id, new.email, new.admin_role) is distinct from (old.id, old.email, old.admin_role)
    and not public.is_super_admin(auth.uid())
  then
    raise exception 'No tienes permiso para cambiar el rol o el correo de un perfil' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();
