-- =====================================================================
-- ZENIT · Archivo 7: cuentas de clientes y compras desde la tienda.
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- Se puede ejecutar más de una vez sin problema.
-- =====================================================================

-- ---------- Cada persona que se registra queda como cliente ----------
create or replace function public.crear_cliente_al_registrarse()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.clientes (user_id, nombre)
  values (
    new.id,
    left(nullif(trim(coalesce(new.raw_user_meta_data->>'nombre', new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')), ''), 80)
  )
  on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists al_registrarse_crear_cliente on auth.users;
create trigger al_registrarse_crear_cliente after insert on auth.users
  for each row execute function public.crear_cliente_al_registrarse();

-- Personas que ya existían (por ejemplo tú)
insert into public.clientes (user_id, nombre)
select u.id, left(nullif(trim(coalesce(u.raw_user_meta_data->>'nombre', u.raw_user_meta_data->>'full_name', '')), ''), 80)
from auth.users u
on conflict (user_id) do nothing;

alter table public.clientes add column if not exists ciudad text;
create index if not exists pedidos_cliente_idx on public.pedidos (cliente_id, creado_en desc);

-- ---------- Quién soy: nombre y si soy del equipo (para la tienda) ----------
create or replace function public.mi_perfil()
returns json language sql stable security definer set search_path = public
as $$
  select json_build_object(
    'nombre', coalesce(
      (select nombre from public.perfiles_equipo where user_id = auth.uid() and activo),
      (select nombre from public.clientes where user_id = auth.uid()),
      (select split_part(email, '@', 1) from auth.users where id = auth.uid())
    ),
    'equipo', exists (select 1 from public.perfiles_equipo where user_id = auth.uid() and activo),
    'rol', (select rol from public.perfiles_equipo where user_id = auth.uid() and activo),
    'telefono', (select telefono from public.clientes where user_id = auth.uid()),
    'ciudad', (select ciudad from public.clientes where user_id = auth.uid()),
    'direccion', (select direccion->>'texto' from public.clientes where user_id = auth.uid())
  )
  where auth.uid() is not null;
$$;

-- ---------- Compra desde la tienda ----------
-- Seguridad: el precio y las unidades los pone la base de datos, nunca el navegador.
-- El pedido queda "pendiente" y las unidades se apartan del inventario al instante.
-- Si se cancela desde el panel, las unidades vuelven.
create or replace function public.crear_pedido_web(p_items jsonb, p_contacto jsonb, p_notas text default null)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_correo   text;
  v_nombre   text := left(trim(coalesce(p_contacto->>'nombre', '')), 80);
  v_tel      text := left(regexp_replace(coalesce(p_contacto->>'telefono', ''), '[^0-9+ ]', '', 'g'), 20);
  v_ciudad   text := left(trim(coalesce(p_contacto->>'ciudad', '')), 60);
  v_dir      text := left(trim(coalesce(p_contacto->>'direccion', '')), 200);
  v_pedido   uuid;
  v_numero   bigint;
  v_total    integer := 0;
  v_item     jsonb;
  v_prod     record;
  v_cant     integer;
  v_item_id  uuid;
begin
  if v_uid is null then raise exception 'Debes iniciar sesión para comprar'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu carrito está vacío';
  end if;
  if jsonb_array_length(p_items) > 20 then raise exception 'Máximo 20 productos por pedido'; end if;
  if length(v_nombre) < 2 then raise exception 'Escribe tu nombre'; end if;
  if length(regexp_replace(v_tel, '[^0-9]', '', 'g')) < 7 then raise exception 'Escribe un teléfono válido'; end if;

  -- Freno contra abusos: máximo 3 pedidos pendientes en 24 horas por persona
  if (select count(*) from public.pedidos
      where cliente_id = v_uid and estado = 'pendiente' and creado_en > now() - interval '1 day') >= 3 then
    raise exception 'Ya tienes pedidos pendientes. Te contactaremos pronto para confirmarlos.';
  end if;

  select email into v_correo from auth.users where id = v_uid;

  insert into public.pedidos (cliente_id, estado, total, canal, datos_contacto, notas, inventario_descontado)
  values (v_uid, 'pendiente', 0, 'tienda',
          jsonb_build_object('nombre', v_nombre, 'telefono', v_tel, 'correo', v_correo, 'ciudad', v_ciudad, 'direccion', v_dir),
          nullif(left(trim(coalesce(p_notas, '')), 500), ''), true)
  returning id, numero into v_pedido, v_numero;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_cant := (v_item->>'cantidad')::integer;
    if v_cant is null or v_cant < 1 or v_cant > 10 then raise exception 'Cantidad no válida (máximo 10 por producto)'; end if;

    select p.id, p.nombre, p.precio, p.stock, coalesce(c.costo, 0) as costo into v_prod
    from public.productos p left join public.producto_costos c on c.producto_id = p.id
    where p.slug = v_item->>'slug' and p.visible
    for update of p;

    if not found then raise exception 'Un producto de tu carrito ya no está disponible'; end if;
    if v_prod.precio is null then raise exception '"%" aún no tiene precio. Escríbenos para cotizarlo.', v_prod.nombre; end if;
    if v_prod.stock < v_cant then
      if v_prod.stock = 0 then raise exception '"%" se agotó. Quítalo del carrito para continuar.', v_prod.nombre; end if;
      if v_prod.stock = 1 then raise exception 'Solo queda 1 unidad de "%". Ajusta la cantidad.', v_prod.nombre; end if;
      raise exception 'Solo quedan % unidades de "%". Ajusta la cantidad.', v_prod.stock, v_prod.nombre;
    end if;

    update public.productos set stock = stock - v_cant where id = v_prod.id;
    insert into public.pedido_items (pedido_id, producto_id, nombre, precio_unitario, cantidad)
    values (v_pedido, v_prod.id, v_prod.nombre, v_prod.precio, v_cant)
    returning id into v_item_id;
    insert into public.pedido_item_costos (item_id, costo_unitario) values (v_item_id, v_prod.costo);
    v_total := v_total + v_prod.precio * v_cant;
  end loop;

  update public.pedidos set total = v_total where id = v_pedido;

  -- Guarda los datos del cliente para la próxima compra
  update public.clientes
  set nombre = v_nombre, telefono = v_tel, ciudad = nullif(v_ciudad, ''),
      direccion = case when v_dir = '' then direccion else jsonb_build_object('texto', v_dir) end
  where user_id = v_uid;

  return json_build_object('numero', v_numero, 'total', v_total);
end $$;

revoke all on function public.mi_perfil() from public, anon;
revoke all on function public.crear_pedido_web(jsonb, jsonb, text) from public, anon;
revoke all on function public.crear_cliente_al_registrarse() from public, anon, authenticated;
grant execute on function public.mi_perfil() to authenticated;
grant execute on function public.crear_pedido_web(jsonb, jsonb, text) to authenticated;
