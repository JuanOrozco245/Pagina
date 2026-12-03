-- =====================================================================
-- ZENIT · Convertir tu usuario en ADMINISTRADOR (se hace una sola vez).
-- 1. En Supabase → Authentication → Users → "Add user" → "Create new user":
--    escribe tu correo y una contraseña, y marca "Auto Confirm User".
-- 2. Cambia el correo de abajo por ese mismo correo y ejecuta este archivo.
-- Después, a los demás trabajadores los creas desde el panel de la tienda.
-- =====================================================================
insert into public.perfiles_equipo (user_id, nombre, rol)
select id, 'Juan', 'admin' from auth.users where email = 'TU-CORREO@ejemplo.com'
on conflict (user_id) do update set rol = 'admin', activo = true;

-- Comprobación: debe mostrar tu correo con el rol admin
select u.email, p.rol from public.perfiles_equipo p join auth.users u on u.id = p.user_id;
