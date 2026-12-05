-- =====================================================================
-- ZENIT · Archivo 8 (TODO EN UNO): ventas, tablero, clientes y compras.
-- Incluye lo de los archivos 6 y 7, así que solo necesitas correr ESTE.
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- Se puede ejecutar más de una vez sin problema.
-- =====================================================================

-- ---------- Costos (privados: solo el equipo los ve, nunca los visitantes ni los clientes) ----------
create table if not exists public.producto_costos (
  producto_id     uuid primary key references public.productos (id) on delete cascade,
  costo           integer not null default 0 check (costo >= 0),
  actualizado_en  timestamptz not null default now()
);

create table if not exists public.pedido_item_costos (
  item_id         uuid primary key references public.pedido_items (id) on delete cascade,
  costo_unitario  integer not null default 0 check (costo_unitario >= 0)
);

alter table public.producto_costos    enable row level security;
alter table public.pedido_item_costos enable row level security;

drop policy if exists "costos ver equipo" on public.producto_costos;
drop policy if exists "costos editar" on public.producto_costos;
create policy "costos ver equipo" on public.producto_costos for select using (public.es_equipo());
create policy "costos editar" on public.producto_costos for all
  using (public.puede_editar()) with check (public.puede_editar());

drop policy if exists "costos venta ver equipo" on public.pedido_item_costos;
create policy "costos venta ver equipo" on public.pedido_item_costos for select using (public.es_equipo());

grant select, insert, update, delete on public.producto_costos to authenticated;
grant select on public.pedido_item_costos to authenticated;

-- ---------- Datos extra de cada venta ----------
alter table public.pedidos add column if not exists canal text not null default 'tienda';
alter table public.pedidos add column if not exists notas text;
alter table public.pedidos add column if not exists registrado_por uuid references auth.users (id) on delete set null;
alter table public.pedidos add column if not exists inventario_descontado boolean not null default true;

do $$ begin
  alter table public.pedidos add constraint pedidos_canal_check
    check (canal in ('tienda', 'whatsapp', 'presencial', 'redes', 'otro'));
exception when duplicate_object then null; end $$;

-- ---------- Registrar una venta (desde el panel) ----------
-- p_items: [{"producto_id": "...", "cantidad": 2, "precio_unitario": 120000}, ...]
-- Descuenta el inventario, guarda el costo del momento y devuelve el número de la venta.
create or replace function public.registrar_venta(
  p_items      jsonb,
  p_contacto   jsonb default '{}'::jsonb,
  p_canal      text default 'presencial',
  p_estado     text default 'pagado',
  p_fecha      timestamptz default now(),
  p_notas      text default null,
  p_descontar  boolean default true
) returns bigint
language plpgsql security definer set search_path = public
as $$
declare
  v_pedido   uuid;
  v_numero   bigint;
  v_total    integer := 0;
  v_item     jsonb;
  v_prod     record;
  v_cant     integer;
  v_precio   integer;
  v_item_id  uuid;
begin
  if not public.puede_editar() then
    raise exception 'No tienes permiso para registrar ventas';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta debe tener al menos un producto';
  end if;
  if p_estado not in ('pendiente', 'pagado', 'enviado', 'entregado') then
    raise exception 'Estado no válido';
  end if;

  insert into public.pedidos (estado, total, datos_contacto, canal, notas, registrado_por, creado_en, inventario_descontado)
  values (p_estado, 0, coalesce(p_contacto, '{}'::jsonb), coalesce(p_canal, 'presencial'), nullif(trim(p_notas), ''),
          auth.uid(), coalesce(p_fecha, now()), p_descontar)
  returning id, numero into v_pedido, v_numero;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_cant := (v_item->>'cantidad')::integer;
    v_precio := (v_item->>'precio_unitario')::integer;
    if v_cant is null or v_cant <= 0 then raise exception 'Cantidad no válida'; end if;
    if v_precio is null or v_precio < 0 then raise exception 'Precio no válido'; end if;

    select p.id, p.nombre, p.stock, coalesce(c.costo, 0) as costo into v_prod
    from public.productos p left join public.producto_costos c on c.producto_id = p.id
    where p.id = (v_item->>'producto_id')::uuid
    for update of p;
    if not found then raise exception 'Uno de los productos ya no existe'; end if;

    if p_descontar then
      if v_prod.stock < v_cant then
        raise exception 'No hay suficientes unidades de "%": quedan %', v_prod.nombre, v_prod.stock;
      end if;
      update public.productos set stock = stock - v_cant where id = v_prod.id;
    end if;

    insert into public.pedido_items (pedido_id, producto_id, nombre, precio_unitario, cantidad)
    values (v_pedido, v_prod.id, v_prod.nombre, v_precio, v_cant)
    returning id into v_item_id;
    insert into public.pedido_item_costos (item_id, costo_unitario) values (v_item_id, v_prod.costo);

    v_total := v_total + v_precio * v_cant;
  end loop;

  update public.pedidos set total = v_total where id = v_pedido;
  return v_numero;
end $$;

-- ---------- Cambiar el estado de una venta ----------
-- Si se cancela, las unidades vuelven al inventario. Si se reactiva, se descuentan de nuevo.
create or replace function public.cambiar_estado_venta(p_pedido uuid, p_estado text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_ped  record;
  v_it   record;
begin
  if not public.puede_editar() then
    raise exception 'No tienes permiso para cambiar ventas';
  end if;
  if p_estado not in ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado') then
    raise exception 'Estado no válido';
  end if;
  select * into v_ped from public.pedidos where id = p_pedido for update;
  if not found then raise exception 'La venta no existe'; end if;
  if v_ped.estado = p_estado then return; end if;

  if v_ped.inventario_descontado then
    if p_estado = 'cancelado' then
      update public.productos p set stock = p.stock + i.cantidad
      from public.pedido_items i where i.pedido_id = p_pedido and i.producto_id = p.id;
    elsif v_ped.estado = 'cancelado' then
      for v_it in
        select i.cantidad, p.id, p.nombre, p.stock from public.pedido_items i
        join public.productos p on p.id = i.producto_id where i.pedido_id = p_pedido for update of p
      loop
        if v_it.stock < v_it.cantidad then
          raise exception 'No hay suficientes unidades de "%" para reactivar la venta: quedan %', v_it.nombre, v_it.stock;
        end if;
        update public.productos set stock = stock - v_it.cantidad where id = v_it.id;
      end loop;
    end if;
  end if;

  update public.pedidos set estado = p_estado where id = p_pedido;
end $$;

-- ---------- Tablero: totales de un periodo ----------
-- Cuentan como venta: pagado, enviado y entregado. Los pendientes se muestran aparte.
create or replace function public.resumen_ventas(p_desde timestamptz, p_hasta timestamptz)
returns json
language plpgsql stable security definer set search_path = public
as $$
declare v json;
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  with ped as (
    select * from public.pedidos where creado_en >= p_desde and creado_en < p_hasta
  ), it as (
    select i.cantidad, i.precio_unitario, coalesce(c.costo_unitario, 0) as costo
    from public.pedido_items i join ped on ped.id = i.pedido_id
    left join public.pedido_item_costos c on c.item_id = i.id
    where ped.estado in ('pagado', 'enviado', 'entregado')
  )
  select json_build_object(
    'ventas',     coalesce((select sum(cantidad * precio_unitario) from it), 0),
    'costo',      coalesce((select sum(cantidad * costo) from it), 0),
    'unidades',   coalesce((select sum(cantidad) from it), 0),
    'pedidos',    (select count(*) from ped where estado in ('pagado', 'enviado', 'entregado')),
    'pendientes', (select count(*) from ped where estado = 'pendiente'),
    'pendientes_valor', coalesce((select sum(total) from ped where estado = 'pendiente'), 0),
    'cancelados', (select count(*) from ped where estado = 'cancelado')
  ) into v;
  return v;
end $$;

-- ---------- Tablero: ventas agrupadas por día, mes o año (hora de Colombia) ----------
create or replace function public.ventas_por_periodo(p_agrupar text, p_desde timestamptz, p_hasta timestamptz)
returns table (periodo date, ventas bigint, costo bigint, unidades bigint, pedidos bigint)
language plpgsql stable security definer set search_path = public
as $$
declare v_unidad text := case p_agrupar when 'mes' then 'month' when 'anio' then 'year' else 'day' end;
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  return query
    select date_trunc(v_unidad, pe.creado_en at time zone 'America/Bogota')::date as periodo,
           coalesce(sum(i.cantidad * i.precio_unitario), 0)::bigint,
           coalesce(sum(i.cantidad * coalesce(c.costo_unitario, 0)), 0)::bigint,
           coalesce(sum(i.cantidad), 0)::bigint,
           count(distinct pe.id)::bigint
    from public.pedidos pe
    join public.pedido_items i on i.pedido_id = pe.id
    left join public.pedido_item_costos c on c.item_id = i.id
    where pe.estado in ('pagado', 'enviado', 'entregado')
      and pe.creado_en >= p_desde and pe.creado_en < p_hasta
    group by 1 order by 1;
end $$;

-- ---------- Tablero: joyas más vendidas ----------
create or replace function public.productos_mas_vendidos(p_desde timestamptz, p_hasta timestamptz, p_limite int default 5)
returns table (producto_id uuid, nombre text, unidades bigint, ventas bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  return query
    select i.producto_id, max(i.nombre), sum(i.cantidad)::bigint, sum(i.cantidad * i.precio_unitario)::bigint
    from public.pedidos pe join public.pedido_items i on i.pedido_id = pe.id
    where pe.estado in ('pagado', 'enviado', 'entregado')
      and pe.creado_en >= p_desde and pe.creado_en < p_hasta
    group by i.producto_id order by 3 desc, 4 desc limit p_limite;
end $$;

-- ---------- Permisos de las funciones ----------
revoke all on function public.registrar_venta(jsonb, jsonb, text, text, timestamptz, text, boolean) from public, anon;
revoke all on function public.cambiar_estado_venta(uuid, text) from public, anon;
revoke all on function public.resumen_ventas(timestamptz, timestamptz) from public, anon;
revoke all on function public.ventas_por_periodo(text, timestamptz, timestamptz) from public, anon;
revoke all on function public.productos_mas_vendidos(timestamptz, timestamptz, int) from public, anon;
grant execute on function public.registrar_venta(jsonb, jsonb, text, text, timestamptz, text, boolean) to authenticated;
grant execute on function public.cambiar_estado_venta(uuid, text) to authenticated;
grant execute on function public.resumen_ventas(timestamptz, timestamptz) to authenticated;
grant execute on function public.ventas_por_periodo(text, timestamptz, timestamptz) to authenticated;
grant execute on function public.productos_mas_vendidos(timestamptz, timestamptz, int) to authenticated;

-- Las notas de la venta las puede editar el equipo que vende (no solo el admin)
drop policy if exists "pedidos administrar" on public.pedidos;
create policy "pedidos administrar" on public.pedidos for update
  using (public.puede_editar()) with check (public.puede_editar());

-- El estado y el total solo cambian con las funciones de arriba (así el inventario siempre cuadra).
revoke update on public.pedidos from authenticated;
grant update (notas, datos_contacto, canal) on public.pedidos to authenticated;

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

-- ---------- Ventas completas: más datos por venta ----------
alter table public.pedidos add column if not exists es_prueba boolean not null default false;
alter table public.pedidos add column if not exists metodo_pago text;
alter table public.pedidos add column if not exists subtotal integer;
alter table public.pedidos add column if not exists descuento integer not null default 0;
alter table public.pedidos add column if not exists envio integer not null default 0;
alter table public.pedidos add column if not exists fecha_pago timestamptz;
alter table public.pedidos add column if not exists fecha_envio timestamptz;
alter table public.pedidos add column if not exists fecha_entrega timestamptz;
alter table public.pedidos add column if not exists transportadora text;
alter table public.pedidos add column if not exists guia text;

update public.pedidos pe set subtotal = coalesce((select sum(i.cantidad * i.precio_unitario) from public.pedido_items i where i.pedido_id = pe.id), 0)
where subtotal is null;
alter table public.pedidos alter column subtotal set default 0;
update public.pedidos set subtotal = 0 where subtotal is null;
alter table public.pedidos alter column subtotal set not null;

do $$ begin
  alter table public.pedidos add constraint pedidos_metodo_check
    check (metodo_pago is null or metodo_pago in ('efectivo', 'transferencia', 'nequi', 'daviplata', 'tarjeta', 'pasarela', 'contraentrega', 'otro'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.pedidos add constraint pedidos_montos_check check (descuento >= 0 and envio >= 0 and subtotal >= 0);
exception when duplicate_object then null; end $$;

create index if not exists pedidos_fecha_idx on public.pedidos (creado_en desc);

-- Pone las fechas de pago, envío y entrega según el estado
create or replace function public.fechas_por_estado(p_pedido uuid, p_estado text, p_cuando timestamptz default now())
returns void language sql security definer set search_path = public
as $$
  update public.pedidos set
    fecha_pago    = case when p_estado in ('pagado', 'enviado', 'entregado') then coalesce(fecha_pago, p_cuando) else fecha_pago end,
    fecha_envio   = case when p_estado in ('enviado', 'entregado') then coalesce(fecha_envio, p_cuando) else fecha_envio end,
    fecha_entrega = case when p_estado = 'entregado' then coalesce(fecha_entrega, p_cuando) else fecha_entrega end
  where id = p_pedido;
$$;

-- ---------- Crear o editar una venta (una sola función para las dos cosas) ----------
-- p_datos: {
--   "items": [{"producto_id": "...", "nombre": "...", "cantidad": 1, "precio_unitario": 120000, "costo_unitario": 50000}],
--   "contacto": {"nombre", "telefono", "correo", "documento", "ciudad", "direccion"},
--   "canal", "estado", "fecha", "notas", "descontar", "metodo_pago", "descuento", "envio",
--   "es_prueba", "transportadora", "guia"
-- }
-- Si no se manda costo_unitario, se toma el costo que tiene el producto en ese momento.
create or replace function public.guardar_venta(p_id uuid, p_datos jsonb)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_ped       record;
  v_id        uuid;
  v_estado    text := coalesce(p_datos->>'estado', 'pagado');
  v_descontar boolean := coalesce((p_datos->>'descontar')::boolean, true);
  v_aplica    boolean;
  v_fecha     timestamptz := coalesce((p_datos->>'fecha')::timestamptz, now());
  v_metodo    text := nullif(p_datos->>'metodo_pago', '');
  v_desc      integer := greatest(0, coalesce((p_datos->>'descuento')::integer, 0));
  v_envio     integer := greatest(0, coalesce((p_datos->>'envio')::integer, 0));
  v_subtotal  integer := 0;
  v_item      jsonb;
  v_prod      record;
  v_cant      integer;
  v_precio    integer;
  v_costo     integer;
  v_nombre    text;
  v_item_id   uuid;
begin
  if not public.puede_editar() then raise exception 'No tienes permiso para registrar o editar ventas'; end if;
  if v_estado not in ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado') then raise exception 'Estado no válido'; end if;
  if jsonb_typeof(p_datos->'items') <> 'array' or jsonb_array_length(p_datos->'items') = 0 then
    raise exception 'La venta debe tener al menos un producto';
  end if;
  v_aplica := v_descontar and v_estado <> 'cancelado';

  if p_id is not null then
    select * into v_ped from public.pedidos where id = p_id for update;
    if not found then raise exception 'La venta no existe'; end if;
    -- Devuelve al inventario lo que había descontado la versión anterior
    if v_ped.inventario_descontado and v_ped.estado <> 'cancelado' then
      update public.productos p set stock = p.stock + i.cantidad
      from public.pedido_items i where i.pedido_id = p_id and i.producto_id = p.id;
    end if;
    delete from public.pedido_items where pedido_id = p_id;
    v_id := p_id;
  else
    insert into public.pedidos (estado, total, registrado_por)
    values (v_estado, 0, auth.uid()) returning id into v_id;
  end if;

  for v_item in select * from jsonb_array_elements(p_datos->'items') loop
    v_cant := (v_item->>'cantidad')::integer;
    v_precio := (v_item->>'precio_unitario')::integer;
    if v_cant is null or v_cant <= 0 then raise exception 'Cantidad no válida'; end if;
    if v_precio is null or v_precio < 0 then raise exception 'Precio no válido'; end if;

    if nullif(v_item->>'producto_id', '') is not null then
      select p.id, p.nombre, p.stock, coalesce(c.costo, 0) as costo into v_prod
      from public.productos p left join public.producto_costos c on c.producto_id = p.id
      where p.id = (v_item->>'producto_id')::uuid for update of p;
      if not found then raise exception 'Uno de los productos ya no existe. Quítalo de la venta.'; end if;
      if v_aplica then
        if v_prod.stock < v_cant then
          raise exception 'No hay suficientes unidades de "%": quedan %', v_prod.nombre, v_prod.stock;
        end if;
        update public.productos set stock = stock - v_cant where id = v_prod.id;
      end if;
      v_nombre := v_prod.nombre;
      v_costo := coalesce((v_item->>'costo_unitario')::integer, v_prod.costo);
    else
      -- Línea libre (producto personalizado o que ya no existe): no mueve inventario
      v_nombre := left(nullif(trim(v_item->>'nombre'), ''), 120);
      if v_nombre is null then raise exception 'Cada producto necesita un nombre'; end if;
      v_prod := null;
      v_costo := coalesce((v_item->>'costo_unitario')::integer, 0);
    end if;

    insert into public.pedido_items (pedido_id, producto_id, nombre, precio_unitario, cantidad)
    values (v_id, case when v_prod is null then null else v_prod.id end, v_nombre, v_precio, v_cant)
    returning id into v_item_id;
    insert into public.pedido_item_costos (item_id, costo_unitario) values (v_item_id, greatest(0, v_costo));
    v_subtotal := v_subtotal + v_precio * v_cant;
  end loop;

  v_desc := least(v_desc, v_subtotal);

  update public.pedidos set
    estado = v_estado,
    creado_en = v_fecha,
    canal = coalesce(nullif(p_datos->>'canal', ''), 'presencial'),
    metodo_pago = v_metodo,
    datos_contacto = coalesce(p_datos->'contacto', '{}'::jsonb),
    notas = nullif(left(trim(coalesce(p_datos->>'notas', '')), 1000), ''),
    es_prueba = coalesce((p_datos->>'es_prueba')::boolean, false),
    transportadora = nullif(left(trim(coalesce(p_datos->>'transportadora', '')), 60), ''),
    guia = nullif(left(trim(coalesce(p_datos->>'guia', '')), 60), ''),
    subtotal = v_subtotal,
    descuento = v_desc,
    envio = v_envio,
    total = v_subtotal - v_desc + v_envio,
    inventario_descontado = v_descontar
  where id = v_id;

  perform public.fechas_por_estado(v_id, v_estado, v_fecha);
  return v_id;
end $$;

-- ---------- Borrar una venta ----------
-- Las de prueba las puede borrar quien vende; las reales solo el administrador.
create or replace function public.eliminar_venta(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_ped record;
begin
  select * into v_ped from public.pedidos where id = p_id for update;
  if not found then raise exception 'La venta no existe'; end if;
  if not (public.es_admin() or (v_ped.es_prueba and public.puede_editar())) then
    raise exception 'Solo el administrador puede borrar ventas reales';
  end if;
  if v_ped.inventario_descontado and v_ped.estado <> 'cancelado' then
    update public.productos p set stock = p.stock + i.cantidad
    from public.pedido_items i where i.pedido_id = p_id and i.producto_id = p.id;
  end if;
  delete from public.pedidos where id = p_id;
end $$;

-- ---------- Cambiar estado: ahora también anota las fechas ----------
create or replace function public.cambiar_estado_venta(p_pedido uuid, p_estado text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_ped  record;
  v_it   record;
begin
  if not public.puede_editar() then raise exception 'No tienes permiso para cambiar ventas'; end if;
  if p_estado not in ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado') then raise exception 'Estado no válido'; end if;
  select * into v_ped from public.pedidos where id = p_pedido for update;
  if not found then raise exception 'La venta no existe'; end if;
  if v_ped.estado = p_estado then return; end if;

  if v_ped.inventario_descontado then
    if p_estado = 'cancelado' then
      update public.productos p set stock = p.stock + i.cantidad
      from public.pedido_items i where i.pedido_id = p_pedido and i.producto_id = p.id;
    elsif v_ped.estado = 'cancelado' then
      for v_it in
        select i.cantidad, p.id, p.nombre, p.stock from public.pedido_items i
        join public.productos p on p.id = i.producto_id where i.pedido_id = p_pedido for update of p
      loop
        if v_it.stock < v_it.cantidad then
          raise exception 'No hay suficientes unidades de "%" para reactivar la venta: quedan %', v_it.nombre, v_it.stock;
        end if;
        update public.productos set stock = stock - v_it.cantidad where id = v_it.id;
      end loop;
    end if;
  end if;

  update public.pedidos set estado = p_estado where id = p_pedido;
  perform public.fechas_por_estado(p_pedido, p_estado, now());
end $$;

-- ---------- Tablero: sin ventas de prueba; ventas = productos menos descuentos (sin envío) ----------
create or replace function public.resumen_ventas(p_desde timestamptz, p_hasta timestamptz)
returns json
language plpgsql stable security definer set search_path = public
as $$
declare v json;
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  with ped as (
    select * from public.pedidos where creado_en >= p_desde and creado_en < p_hasta and not es_prueba
  ), validas as (
    select * from ped where estado in ('pagado', 'enviado', 'entregado')
  ), it as (
    select i.cantidad, coalesce(c.costo_unitario, 0) as costo
    from public.pedido_items i join validas on validas.id = i.pedido_id
    left join public.pedido_item_costos c on c.item_id = i.id
  )
  select json_build_object(
    'ventas',     coalesce((select sum(subtotal - descuento) from validas), 0),
    'costo',      coalesce((select sum(cantidad * costo) from it), 0),
    'unidades',   coalesce((select sum(cantidad) from it), 0),
    'pedidos',    (select count(*) from validas),
    'descuentos', coalesce((select sum(descuento) from validas), 0),
    'envios',     coalesce((select sum(envio) from validas), 0),
    'pendientes', (select count(*) from ped where estado = 'pendiente'),
    'pendientes_valor', coalesce((select sum(total) from ped where estado = 'pendiente'), 0),
    'cancelados', (select count(*) from ped where estado = 'cancelado')
  ) into v;
  return v;
end $$;

create or replace function public.ventas_por_periodo(p_agrupar text, p_desde timestamptz, p_hasta timestamptz)
returns table (periodo date, ventas bigint, costo bigint, unidades bigint, pedidos bigint)
language plpgsql stable security definer set search_path = public
as $$
declare v_unidad text := case p_agrupar when 'mes' then 'month' when 'anio' then 'year' else 'day' end;
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  return query
    with validas as (
      select pe.id, pe.subtotal - pe.descuento as neto,
             date_trunc(v_unidad, pe.creado_en at time zone 'America/Bogota')::date as per
      from public.pedidos pe
      where pe.estado in ('pagado', 'enviado', 'entregado') and not pe.es_prueba
        and pe.creado_en >= p_desde and pe.creado_en < p_hasta
    ), it as (
      select v.per, sum(i.cantidad * coalesce(c.costo_unitario, 0)) as costo, sum(i.cantidad) as unidades
      from validas v join public.pedido_items i on i.pedido_id = v.id
      left join public.pedido_item_costos c on c.item_id = i.id
      group by v.per
    )
    select v.per, sum(v.neto)::bigint, coalesce(max(it.costo), 0)::bigint, coalesce(max(it.unidades), 0)::bigint, count(*)::bigint
    from validas v left join it on it.per = v.per
    group by v.per order by v.per;
end $$;

create or replace function public.productos_mas_vendidos(p_desde timestamptz, p_hasta timestamptz, p_limite int default 5)
returns table (producto_id uuid, nombre text, unidades bigint, ventas bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  return query
    select i.producto_id, max(i.nombre), sum(i.cantidad)::bigint, sum(i.cantidad * i.precio_unitario)::bigint
    from public.pedidos pe join public.pedido_items i on i.pedido_id = pe.id
    where pe.estado in ('pagado', 'enviado', 'entregado') and not pe.es_prueba
      and pe.creado_en >= p_desde and pe.creado_en < p_hasta
    group by i.producto_id order by 3 desc, 4 desc limit p_limite;
end $$;

-- Nombres del equipo (para mostrar quién registró cada venta)
create or replace function public.nombres_equipo()
returns table (user_id uuid, nombre text)
language sql stable security definer set search_path = public
as $$ select user_id, nombre from public.perfiles_equipo where public.es_equipo(); $$;

-- Compras de la tienda: guardan también el subtotal
create or replace function public.ajustar_subtotal_web()
returns trigger language plpgsql as $$
begin
  if new.canal = 'tienda' and new.descuento = 0 and new.envio = 0 then new.subtotal := new.total; end if;
  return new;
end $$;
drop trigger if exists pedidos_subtotal_web on public.pedidos;
create trigger pedidos_subtotal_web before update of total on public.pedidos
  for each row execute function public.ajustar_subtotal_web();

revoke all on function public.guardar_venta(uuid, jsonb) from public, anon;
revoke all on function public.eliminar_venta(uuid) from public, anon;
revoke all on function public.fechas_por_estado(uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.nombres_equipo() from public, anon;
grant execute on function public.guardar_venta(uuid, jsonb) to authenticated;
grant execute on function public.eliminar_venta(uuid) to authenticated;
grant execute on function public.nombres_equipo() to authenticated;
