-- =====================================================================
-- ZENIT · Archivo 5: le da el cargo de Administrador a Juan.
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- Si el correo no existe en Authentication → Users, muestra un error claro en vez de "Success".
-- =====================================================================
do $$
declare
  v_correo text := 'juans4822@gmail.com';
  v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(v_correo);
  if v_id is null then
    raise exception 'No existe un usuario con el correo %. Revísalo en Authentication → Users.', v_correo;
  end if;

  insert into public.perfiles_equipo (user_id, nombre, rol, activo)
  values (v_id, 'Juan', 'admin', true)
  on conflict (user_id) do update set rol = 'admin', activo = true;

  raise notice 'Listo: % ya es Administrador.', v_correo;
end $$;

select u.email as correo, p.nombre, p.rol, p.activo
from public.perfiles_equipo p join auth.users u on u.id = p.user_id;
