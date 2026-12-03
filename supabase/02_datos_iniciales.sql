-- =====================================================================
-- ZENIT · Archivo 2 de 2: datos iniciales (categorías, estilos y los 17 productos actuales).
-- Ejecútalo después del archivo 1, en SQL Editor → New query → Run.
-- =====================================================================

insert into public.categorias (slug, nombre, descripcion, orden) values
  ('topos', 'Topos', 'Pequeños, luminosos y para todos los días.', 0),
  ('pulseras', 'Pulseras', 'Oro que acompaña cada movimiento.', 1),
  ('cadenas', 'Cadenas', 'La base de todo buen conjunto.', 2)
on conflict (slug) do nothing;

insert into public.estilos (slug, nombre, orden) values
  ('corazones', 'Corazones', 0),
  ('cruces', 'Cruces', 1),
  ('celestiales', 'Celestiales', 2),
  ('naturaleza', 'Naturaleza', 3)
on conflict (slug) do nothing;

insert into public.productos (slug, nombre, descripcion, categoria_slug, publico, estilo_slug, precio, caracteristicas, peso_gramos, stock, destacado, visible, orden) values
  ('topos-trebol', 'Topos Trébol', 'Trébol de cuatro hojas con textura radial que atrapa la luz desde cualquier ángulo.', 'topos', 'ella', 'naturaleza', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 0),
  ('topos-rayo', 'Topos Rayo', 'Rayo de líneas limpias y carácter atrevido, para un toque moderno.', 'topos', 'unisex', 'celestiales', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 1),
  ('topos-estrella', 'Topos Estrella', 'Estrella de cinco puntas con acabado pulido brillante.', 'topos', 'unisex', 'celestiales', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 2),
  ('topos-flor-relieve', 'Topos Flor en relieve', 'Flor de pétalos en relieve con un centro esférico que resalta su volumen.', 'topos', 'ella', 'naturaleza', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 3),
  ('topos-corazon-radiante', 'Topos Corazón radiante', 'Corazón con grabado radial que crea destellos al moverse.', 'topos', 'ella', 'corazones', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 4),
  ('topos-cruz-destello', 'Topos Cruz destello', 'Cruz delicada con piedras brillantes a lo largo de sus brazos.', 'topos', 'unisex', 'cruces', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 5),
  ('topos-luna', 'Topos Luna', 'Media luna de líneas suaves y acabado pulido.', 'topos', 'unisex', 'celestiales', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 6),
  ('topos-sol', 'Topos Sol', 'Disco solar con grabado radial y borde definido.', 'topos', 'unisex', 'celestiales', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, true, true, 7),
  ('topos-alas', 'Topos Alas', 'Alas con plumas finamente grabadas, ligeras y llenas de detalle.', 'topos', 'ella', 'naturaleza', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 8),
  ('topos-huella', 'Topos Huella', 'Huella de textura satinada, para quienes llevan a sus mascotas en el corazón.', 'topos', 'unisex', 'naturaleza', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 9),
  ('topos-flor-lisa', 'Topos Flor lisa', 'Flor de cinco pétalos redondeados con acabado pulido y minimalista.', 'topos', 'ella', 'naturaleza', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 10),
  ('topos-cruz-grabada', 'Topos Cruz grabada', 'Cruz con grabado tradicional que le da carácter y tradición.', 'topos', 'unisex', 'cruces', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 11),
  ('topos-cruz-lisa', 'Topos Cruz lisa', 'Cruz sencilla de acabado pulido, un clásico para todos los días.', 'topos', 'unisex', 'cruces', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 12),
  ('topos-corazon-calado', 'Topos Corazón calado', 'Corazón calado de contorno fino, ligero y delicado.', 'topos', 'ella', 'corazones', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 13),
  ('topos-corazon-clasico', 'Topos Corazón clásico', 'Corazón abombado de acabado espejo, un clásico atemporal.', 'topos', 'ella', 'corazones', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 14),
  ('topos-corazon-lineas', 'Topos Corazón de líneas', 'Corazón con líneas grabadas que juegan con la luz.', 'topos', 'ella', 'corazones', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 15),
  ('topos-corazon-perlado', 'Topos Corazón perlado', 'Corazón calado con borde de pequeñas esferas que le dan textura.', 'topos', 'ella', 'corazones', null, '[{"nombre": "Material", "valor": "Oro de 18 kilates"}, {"nombre": "Peso", "valor": "0,8 g"}]'::jsonb, 0.8, 0, false, true, 16)
on conflict (slug) do nothing;

-- Fotos actuales (están dentro de la página, en /public/imagenes/productos)
insert into public.producto_imagenes (producto_id, ruta, alt, orden)
select id, '/imagenes/productos/' || slug || '.webp', nombre, 0 from public.productos p
where not exists (select 1 from public.producto_imagenes i where i.producto_id = p.id);
