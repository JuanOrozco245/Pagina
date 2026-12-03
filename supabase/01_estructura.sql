-- =====================================================================
-- ZENIT · Base de datos (Supabase / PostgreSQL)
-- Archivo 1 de 2: estructura, roles y permisos.
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- Se puede ejecutar una sola vez en un proyecto nuevo.
-- =====================================================================

-- ---------- Roles del equipo ----------
-- admin:    todo (productos, inventario, pedidos, clientes, usuarios del equipo)
-- editor:   crea y edita productos, fotos e inventario
-- consulta: solo ve productos, inventario y pedidos
create type public.rol_equipo as enum ('admin', 'editor', 'consulta');

create table public.perfiles_equipo (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null,
  rol        public.rol_equipo not null default 'consulta',
  activo     boolean not null default true,
  creado_en  timestamptz not null default now()
);

-- Rol de quien hace la consulta (null si no es del equipo o está inactivo)
create or replace function public.rol_actual()
returns public.rol_equipo
language sql stable security definer set search_path = public
as $$
  select rol from public.perfiles_equipo where user_id = auth.uid() and activo
$$;

create or replace function public.es_equipo()
returns boolean language sql stable security definer set search_path = public
as $$ select public.rol_actual() is not null $$;

create or replace function public.puede_editar()
returns boolean language sql stable security definer set search_path = public
as $$ select public.rol_actual() in ('admin', 'editor') $$;

create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select public.rol_actual() = 'admin' $$;

-- ---------- Catálogo ----------
create table public.categorias (
  slug        text primary key,
  nombre      text not null,
  descripcion text,
  orden       int not null default 0
);

create table public.estilos (
  slug   text primary key,
  nombre text not null,
  orden  int not null default 0
);

create table public.productos (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre           text not null,
  descripcion      text,
  categoria_slug   text not null references public.categorias (slug) on update cascade,
  publico          text not null default 'unisex' check (publico in ('ella', 'el', 'unisex')),
  estilo_slug      text references public.estilos (slug) on update cascade on delete set null,
  precio           integer check (precio is null or precio >= 0),   -- en pesos colombianos, sin decimales
  caracteristicas  jsonb not null default '[]'::jsonb,              -- [{"nombre":"Peso","valor":"0,8 g"}, ...]
  peso_gramos      numeric(8,2),
  stock            integer not null default 0 check (stock >= 0),
  stock_minimo     integer not null default 2 check (stock_minimo >= 0),
  destacado        boolean not null default false,
  visible          boolean not null default true,                   -- false = oculto en la tienda, sin borrarlo
  orden            int not null default 0,
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now(),
  actualizado_por  uuid references auth.users (id) on delete set null
);
create index productos_categoria_idx on public.productos (categoria_slug) where visible;
create index productos_publico_idx on public.productos (publico) where visible;

create table public.producto_imagenes (
  id           uuid primary key default gen_random_uuid(),
  producto_id  uuid not null references public.productos (id) on delete cascade,
  ruta         text not null,          -- ruta en Supabase Storage (bucket "productos") o "/imagenes/..." del sitio
  alt          text,
  orden        int not null default 0,  -- 0 = foto principal
  creado_en    timestamptz not null default now()
);
create index producto_imagenes_producto_idx on public.producto_imagenes (producto_id, orden);

-- ---------- Clientes ----------
create table public.clientes (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  nombre     text,
  telefono   text,
  direccion  jsonb,
  creado_en  timestamptz not null default now()
);

-- ---------- Pedidos (se usarán al conectar la pasarela de pagos) ----------
create table public.pedidos (
  id                uuid primary key default gen_random_uuid(),
  numero            bigint generated always as identity unique,
  cliente_id        uuid references auth.users (id) on delete set null,  -- null = compra sin cuenta
  estado            text not null default 'pendiente'
                    check (estado in ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado')),
  total             integer not null default 0 check (total >= 0),
  datos_contacto    jsonb,
  referencia_pago   text,
  creado_en         timestamptz not null default now(),
  actualizado_en    timestamptz not null default now()
);
create index pedidos_cliente_idx on public.pedidos (cliente_id);

create table public.pedido_items (
  id               uuid primary key default gen_random_uuid(),
  pedido_id        uuid not null references public.pedidos (id) on delete cascade,
  producto_id      uuid references public.productos (id) on delete set null,
  nombre           text not null,      -- copia del nombre al momento de la compra
  precio_unitario  integer not null check (precio_unitario >= 0),
  cantidad         integer not null check (cantidad > 0)
);
create index pedido_items_pedido_idx on public.pedido_items (pedido_id);

-- ---------- Historial de cambios (quién cambió qué y cuándo) ----------
create table public.historial_cambios (
  id          bigint generated always as identity primary key,
  tabla       text not null,
  registro_id text,
  accion      text not null,
  antes       jsonb,
  despues     jsonb,
  usuario_id  uuid,
  fecha       timestamptz not null default now()
);

create or replace function public.registrar_cambio()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.historial_cambios (tabla, registro_id, accion, antes, despues, usuario_id)
  values (
    tg_table_name,
    coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id',
             (case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'slug'),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end,
    auth.uid()
  );
  return coalesce(new, old);
end $$;

create or replace function public.marcar_actualizado()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  if tg_table_name = 'productos' then new.actualizado_por := auth.uid(); end if;
  return new;
end $$;

create trigger productos_actualizado before update on public.productos
  for each row execute function public.marcar_actualizado();
create trigger pedidos_actualizado before update on public.pedidos
  for each row execute function public.marcar_actualizado();

create trigger historial_productos after insert or update or delete on public.productos
  for each row execute function public.registrar_cambio();
create trigger historial_imagenes after insert or update or delete on public.producto_imagenes
  for each row execute function public.registrar_cambio();
create trigger historial_categorias after insert or update or delete on public.categorias
  for each row execute function public.registrar_cambio();
create trigger historial_equipo after insert or update or delete on public.perfiles_equipo
  for each row execute function public.registrar_cambio();
create trigger historial_pedidos after update on public.pedidos
  for each row execute function public.registrar_cambio();

-- ---------- Seguridad: RLS en todas las tablas ----------
alter table public.perfiles_equipo   enable row level security;
alter table public.categorias        enable row level security;
alter table public.estilos           enable row level security;
alter table public.productos         enable row level security;
alter table public.producto_imagenes enable row level security;
alter table public.clientes          enable row level security;
alter table public.pedidos           enable row level security;
alter table public.pedido_items      enable row level security;
alter table public.historial_cambios enable row level security;

-- Catálogo: cualquiera ve lo visible; el equipo ve todo; editores y admin modifican; solo admin borra
create policy "catalogo visible" on public.categorias for select using (true);
create policy "categorias editar" on public.categorias for all
  using (public.puede_editar()) with check (public.puede_editar());

create policy "estilos visibles" on public.estilos for select using (true);
create policy "estilos editar" on public.estilos for all
  using (public.puede_editar()) with check (public.puede_editar());

create policy "productos visibles o equipo" on public.productos for select
  using (visible or public.es_equipo());
create policy "productos crear" on public.productos for insert
  with check (public.puede_editar());
create policy "productos editar" on public.productos for update
  using (public.puede_editar()) with check (public.puede_editar());
create policy "productos borrar" on public.productos for delete
  using (public.es_admin());

create policy "imagenes visibles o equipo" on public.producto_imagenes for select
  using (public.es_equipo() or exists (
    select 1 from public.productos p where p.id = producto_id and p.visible));
create policy "imagenes editar" on public.producto_imagenes for all
  using (public.puede_editar()) with check (public.puede_editar());

-- Equipo: cada quien ve su perfil; solo el admin ve y administra a todos
create policy "equipo ver" on public.perfiles_equipo for select
  using (user_id = auth.uid() or public.es_admin());
create policy "equipo administrar" on public.perfiles_equipo for all
  using (public.es_admin()) with check (public.es_admin());

-- Clientes: cada cliente ve y edita solo sus datos; admin y consulta pueden verlos
create policy "cliente propio ver" on public.clientes for select
  using (user_id = auth.uid() or public.rol_actual() in ('admin', 'consulta'));
create policy "cliente propio crear" on public.clientes for insert
  with check (user_id = auth.uid());
create policy "cliente propio editar" on public.clientes for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Pedidos: cada cliente ve los suyos; el equipo los ve; solo admin los modifica.
-- (Los pedidos los creará el servidor al confirmar el pago, no el navegador.)
create policy "pedidos ver" on public.pedidos for select
  using (cliente_id = auth.uid() or public.es_equipo());
create policy "pedidos administrar" on public.pedidos for update
  using (public.es_admin()) with check (public.es_admin());

create policy "items ver" on public.pedido_items for select
  using (public.es_equipo() or exists (
    select 1 from public.pedidos pe where pe.id = pedido_id and pe.cliente_id = auth.uid()));

create policy "historial solo admin" on public.historial_cambios for select
  using (public.es_admin());

-- ---------- Permisos de la API (tabla por tabla) ----------
grant usage on schema public to anon, authenticated;
grant select on public.categorias, public.estilos, public.productos, public.producto_imagenes to anon, authenticated;
grant insert, update, delete on public.categorias, public.estilos, public.productos, public.producto_imagenes to authenticated;
grant select, insert, update, delete on public.perfiles_equipo to authenticated;
grant select, insert, update on public.clientes to authenticated;
grant select, update on public.pedidos to authenticated;
grant select on public.pedido_items, public.historial_cambios to authenticated;
grant usage on type public.rol_equipo to authenticated;
grant execute on function public.rol_actual(), public.es_equipo(), public.puede_editar(), public.es_admin() to anon, authenticated;

-- ---------- Fotos: almacenamiento ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "fotos productos ver" on storage.objects for select
  using (bucket_id = 'productos');
create policy "fotos productos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'productos' and public.puede_editar());
create policy "fotos productos cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'productos' and public.puede_editar());
create policy "fotos productos borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'productos' and public.puede_editar());
