-- =====================================================================
-- ZENIT · Archivo 6: ventas, costos y tablero.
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
