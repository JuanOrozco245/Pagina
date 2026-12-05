-- =====================================================================
-- ZENIT · Archivo 11: marcar una venta como Real o de Prueba con un botón.
-- Pasar de Prueba a Real: quien vende. Pasar de Real a Prueba: solo el administrador
-- (porque las de prueba se pueden borrar).
-- =====================================================================
create or replace function public.cambiar_tipo_venta(p_id uuid, p_prueba boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_ped record;
begin
  if not public.puede_editar() then raise exception 'No tienes permiso para cambiar ventas'; end if;
  select * into v_ped from public.pedidos where id = p_id for update;
  if not found then raise exception 'La venta no existe'; end if;
  if v_ped.es_prueba = p_prueba then return; end if;
  if p_prueba and not public.es_admin() then
    raise exception 'Solo el administrador puede marcar una venta real como prueba';
  end if;
  update public.pedidos set es_prueba = p_prueba where id = p_id;
end $$;

revoke all on function public.cambiar_tipo_venta(uuid, boolean) from public, anon;
grant execute on function public.cambiar_tipo_venta(uuid, boolean) to authenticated;
