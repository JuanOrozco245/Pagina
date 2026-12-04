-- =====================================================================
-- ZENIT · Archivo 4: deja la base igual a la tienda actual (5 productos)
-- y agrega lo que necesita el panel de administración para el equipo.
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- Se puede ejecutar más de una vez sin problema.
-- =====================================================================

-- ---------- Categorías y estilos (si ya existen, no se tocan) ----------
insert into public.categorias (slug, nombre, descripcion, orden) values
  ('topos', 'Topos', 'Pequeños, luminosos y para todos los días.', 0),
  ('pulseras', 'Pulseras', 'Oro que acompaña cada movimiento.', 1),
  ('cadenas', 'Cadenas', 'La base de todo buen conjunto.', 2)
on conflict (slug) do nothing;

insert into public.estilos (slug, nombre, orden) values
  ('corazones', 'Corazones', 0),
  ('cruces', 'Cruces', 1),
  ('celestiales', 'Celestiales', 2),
  ('naturaleza', 'Naturaleza', 3),
  ('clasicos', 'Clásicos', 4)
on conflict (slug) do nothing;

-- ---------- Productos: solo quedan los 5 que tienen foto ----------
delete from public.productos
where slug not in ('topos-alas', 'topos-huella', 'topos-corazon-calado', 'topos-esfera-diamantada', 'topos-esfera-mini');

insert into public.productos (slug, nombre, descripcion, categoria_slug, publico, estilo_slug, precio, caracteristicas, peso_gramos, stock, destacado, visible, orden) values
  ('topos-esfera-diamantada', 'Topos Esfera diamantada', 'Esfera con corte diamante que multiplica los destellos con cada movimiento.', 'topos', 'unisex', 'clasicos', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 0),
  ('topos-esfera-mini', 'Topos Esfera mini', 'Esfera pequeña y discreta, ideal para el día a día o un segundo agujero.', 'topos', 'unisex', 'clasicos', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 1),
  ('topos-alas', 'Topos Alas', 'Alas con plumas finamente grabadas, ligeras y llenas de detalle.', 'topos', 'ella', 'naturaleza', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 2),
  ('topos-huella', 'Topos Huella', 'Huella de textura satinada, para quienes llevan a sus mascotas en el corazón.', 'topos', 'unisex', 'naturaleza', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 3),
  ('topos-corazon-calado', 'Topos Corazón calado', 'Corazón calado de contorno fino, ligero y delicado.', 'topos', 'ella', 'corazones', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 4)
on conflict (slug) do update set destacado = excluded.destacado, orden = excluded.orden;

insert into public.producto_imagenes (producto_id, ruta, alt, orden)
select id, '/imagenes/productos/' || slug || '.webp', nombre, 0 from public.productos p
where not exists (select 1 from public.producto_imagenes i where i.producto_id = p.id);

-- ---------- Equipo: funciones que usa el panel (solo para el administrador) ----------
-- Lista del equipo con su correo (el correo vive en la tabla de usuarios de Supabase).
create or replace function public.listar_equipo()
returns table (user_id uuid, correo text, nombre text, rol public.rol_equipo, activo boolean, creado_en timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo el administrador puede ver el equipo';
  end if;
  return query
    select p.user_id, u.email::text, p.nombre, p.rol, p.activo, p.creado_en
    from public.perfiles_equipo p
    join auth.users u on u.id = p.user_id
    order by p.creado_en;
end $$;

-- Da acceso al panel a un usuario que ya existe en Authentication → Users, buscándolo por correo.
create or replace function public.asignar_equipo(p_correo text, p_nombre text, p_rol public.rol_equipo)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.es_admin() then
    raise exception 'Solo el administrador puede agregar personas al equipo';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_correo));
  if v_id is null then
    raise exception 'No existe un usuario con el correo %. Primero créalo en Supabase → Authentication → Users → Add user.', p_correo;
  end if;
  insert into public.perfiles_equipo (user_id, nombre, rol, activo)
  values (v_id, coalesce(nullif(trim(p_nombre), ''), split_part(p_correo, '@', 1)), p_rol, true)
  on conflict (user_id) do update set nombre = excluded.nombre, rol = excluded.rol, activo = true;
end $$;

-- Nadie puede quitarse a sí mismo el rol de administrador ni desactivarse (evita quedar sin acceso).
create or replace function public.proteger_admin_propio()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and old.user_id = auth.uid() then
    if tg_op = 'DELETE' or new.rol <> 'admin' or not new.activo then
      raise exception 'No puedes quitarte tu propio acceso de administrador';
    end if;
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists equipo_proteger_admin on public.perfiles_equipo;
create trigger equipo_proteger_admin before update or delete on public.perfiles_equipo
  for each row when (old.rol = 'admin') execute function public.proteger_admin_propio();

revoke all on function public.listar_equipo() from public, anon;
revoke all on function public.asignar_equipo(text, text, public.rol_equipo) from public, anon;
grant execute on function public.listar_equipo() to authenticated;
grant execute on function public.asignar_equipo(text, text, public.rol_equipo) to authenticated;
