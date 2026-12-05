-- =====================================================================
-- ZENIT · Archivo 9: numeración de ventas sin huecos al borrar.
-- Si borras la última venta, la siguiente reutiliza su número.
-- Si borras todas, la siguiente vuelve a ser la #1.
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- =====================================================================

create or replace function public.ajustar_numeracion_ventas()
returns void language plpgsql security definer set search_path = public
as $$
declare v_max bigint;
begin
  select max(numero) into v_max from public.pedidos;
  perform setval(pg_get_serial_sequence('public.pedidos', 'numero'), coalesce(v_max, 1), v_max is not null);
end $$;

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
  perform public.ajustar_numeracion_ventas();
end $$;

revoke all on function public.ajustar_numeracion_ventas() from public, anon, authenticated;

-- Ajusta ya la numeración con las ventas que existen hoy
select public.ajustar_numeracion_ventas();
