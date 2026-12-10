-- 13 · Tablero: elegir si suman solo las ventas cobradas o todas (menos las canceladas)
-- p_estado: 'cobradas' = pagado, enviado, entregado · 'todas' = todo menos cancelado

drop function if exists public.resumen_ventas(timestamptz, timestamptz, text);
drop function if exists public.ventas_por_periodo(text, timestamptz, timestamptz, text);

create or replace function public.resumen_ventas(
  p_desde timestamptz, p_hasta timestamptz, p_tipo text default 'reales', p_estado text default 'cobradas'
) returns json
language plpgsql stable security definer set search_path = public as $$
declare v json;
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  with ped as (
    select * from public.pedidos
    where creado_en >= p_desde and creado_en < p_hasta
      and (p_tipo = 'todas' or es_prueba = (p_tipo = 'prueba'))
  ), validas as (
    select * from ped
    where case when p_estado = 'todas' then estado <> 'cancelado'
               else estado in ('pagado', 'enviado', 'entregado') end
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

create or replace function public.ventas_por_periodo(
  p_agrupar text, p_desde timestamptz, p_hasta timestamptz, p_tipo text default 'reales', p_estado text default 'cobradas'
) returns table(periodo date, ventas bigint, costo bigint, unidades bigint, pedidos bigint)
language plpgsql stable security definer set search_path = public as $$
declare v_unidad text := case p_agrupar when 'mes' then 'month' when 'anio' then 'year' else 'day' end;
begin
  if not public.es_equipo() then raise exception 'Solo el equipo puede ver el tablero'; end if;
  return query
    with validas as (
      select pe.id, pe.subtotal - pe.descuento as neto,
             date_trunc(v_unidad, pe.creado_en at time zone 'America/Bogota')::date as per
      from public.pedidos pe
      where case when p_estado = 'todas' then pe.estado <> 'cancelado'
                 else pe.estado in ('pagado', 'enviado', 'entregado') end
        and (p_tipo = 'todas' or pe.es_prueba = (p_tipo = 'prueba'))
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

grant execute on function public.resumen_ventas(timestamptz, timestamptz, text, text) to authenticated;
grant execute on function public.ventas_por_periodo(text, timestamptz, timestamptz, text, text) to authenticated;
revoke all on function public.resumen_ventas(timestamptz, timestamptz, text, text) from public, anon;
revoke all on function public.ventas_por_periodo(text, timestamptz, timestamptz, text, text) from public, anon;
