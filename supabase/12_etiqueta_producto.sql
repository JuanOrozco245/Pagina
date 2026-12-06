-- =====================================================================
-- ZENIT · Archivo 12: etiqueta de cada joya en el catálogo (Nuevo, Más vendido…).
-- Ya está aplicado en tu Supabase; queda aquí como registro.
-- =====================================================================
alter table public.productos add column if not exists etiqueta text;
do $$ begin
  alter table public.productos add constraint productos_etiqueta_check
    check (etiqueta is null or etiqueta in ('nuevo', 'mas_vendido', 'edicion_limitada', 'favorito'));
exception when duplicate_object then null; end $$;
