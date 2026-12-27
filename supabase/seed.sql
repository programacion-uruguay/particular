-- =============================================================================
-- seed.sql · Datos demo locales (Uruguay · es-UY · America/Montevideo)
-- Clave para todos los usuarios demo: Demo1234!
-- =============================================================================

set search_path = public, extensions;

-- 1. Tenants
insert into public.tenants (
  id, nombre, slug, zona_horaria, moneda_base,
  minutos_cancelacion, buffer_traslado_min_default, direccion_sede, max_reprogramaciones
) values
  (
    '11111111-1111-4111-8111-111111111111',
    'Academia Profe.dev',
    'profe-dev',
    'America/Montevideo',
    'UYU',
    60,
    30,
    'La Blanqueada, Montevideo',
    2
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Otra Academia Demo',
    'otra-academia',
    'America/Montevideo',
    'UYU',
    60,
    30,
    'Cordón, Montevideo',
    2
  )
on conflict (id) do nothing;

-- 2. Usuarios demo en auth.users + auth.identities
--    GoTrue exige strings vacíos (nunca NULL) en tokens y una fila en auth.identities.
create or replace function pg_temp.crear_usuario_demo(
  p_id uuid,
  p_email text,
  p_nombre text,
  p_password text
) returns void language plpgsql as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token,
    created_at, updated_at
  ) values (
    '00000000-0000-0000-0000-000000000000',
    p_id,
    'authenticated',
    'authenticated',
    p_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', p_nombre),
    '', '', '', '', '', '', '', '',
    now(), now()
  )
  on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(),
    p_id,
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true, 'phone_verified', false),
    'email',
    p_id::text,
    now(), now(), now()
  )
  on conflict (provider_id, provider) do nothing;
end $$;

select pg_temp.crear_usuario_demo('aaaaaaaa-0000-4000-8000-000000000001', 'admin@profe.dev',     'Valentina Sosa',    'Demo1234!');
select pg_temp.crear_usuario_demo('aaaaaaaa-0000-4000-8000-000000000002', 'docente@profe.dev',   'Martín Rodríguez',  'Demo1234!');
select pg_temp.crear_usuario_demo('aaaaaaaa-0000-4000-8000-000000000003', 'docente2@profe.dev',  'Lucía Pérez',       'Demo1234!');
select pg_temp.crear_usuario_demo('aaaaaaaa-0000-4000-8000-000000000004', 'tutor@profe.dev',     'Carolina Gómez',    'Demo1234!');
select pg_temp.crear_usuario_demo('aaaaaaaa-0000-4000-8000-000000000005', 'sofia@profe.dev',     'Sofía Gómez',       'Demo1234!');
select pg_temp.crear_usuario_demo('aaaaaaaa-0000-4000-8000-000000000006', 'pendiente@profe.dev', 'Usuario Pendiente', 'Demo1234!');
select pg_temp.crear_usuario_demo('bbbbbbbb-0000-4000-8000-000000000001', 'admin@otra.uy',       'Admin Otra',        'Demo1234!');

-- 3. Limpiar filas auto-creadas en alumnos para los perfiles demo antes de cambiar roles/tenants
delete from public.alumnos
where perfil_id in (
  'aaaaaaaa-0000-4000-8000-000000000001',
  'aaaaaaaa-0000-4000-8000-000000000002',
  'aaaaaaaa-0000-4000-8000-000000000003',
  'aaaaaaaa-0000-4000-8000-000000000004',
  'aaaaaaaa-0000-4000-8000-000000000005',
  'aaaaaaaa-0000-4000-8000-000000000006',
  'bbbbbbbb-0000-4000-8000-000000000001'
);

-- Activación de perfiles creados por private.handle_new_user()
update public.perfiles set
  tenant_id = '11111111-1111-4111-8111-111111111111',
  rol = 'admin', activo = true, telefono = '099 100 001'
where id = 'aaaaaaaa-0000-4000-8000-000000000001';

update public.perfiles set
  tenant_id = '11111111-1111-4111-8111-111111111111',
  rol = 'docente', activo = true, telefono = '099 100 002'
where id = 'aaaaaaaa-0000-4000-8000-000000000002';

update public.perfiles set
  tenant_id = '11111111-1111-4111-8111-111111111111',
  rol = 'docente', activo = true, telefono = '099 100 003'
where id = 'aaaaaaaa-0000-4000-8000-000000000003';

update public.perfiles set
  tenant_id = '11111111-1111-4111-8111-111111111111',
  rol = 'tutor', activo = true, telefono = '099 100 004'
where id = 'aaaaaaaa-0000-4000-8000-000000000004';

update public.perfiles set
  tenant_id = '11111111-1111-4111-8111-111111111111',
  rol = 'alumno', activo = true
where id = 'aaaaaaaa-0000-4000-8000-000000000005';

-- pendiente@profe.dev queda deliberadamente con rol='pendiente', activo=false, tenant_id=null para testear aislamiento
update public.perfiles set
  tenant_id = null,
  rol = 'pendiente', activo = false
where id = 'aaaaaaaa-0000-4000-8000-000000000006';

update public.perfiles set
  tenant_id = '22222222-2222-4222-8222-222222222222',
  rol = 'admin', activo = true
where id = 'bbbbbbbb-0000-4000-8000-000000000001';

-- 4. Alumnos (menores y vínculos)
insert into public.alumnos (
  id, tenant_id, perfil_id, nombre_completo, fecha_nacimiento,
  direccion_domicilio, direccion_validada, notas_generales_internas,
  instituto, carrera, curso
) values
  (
    'cccccccc-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    null,
    'Mateo Gómez',
    '2012-05-14',
    'Av. Brasil 2850, Pocitos',
    true,
    'SECRETO_INTERNO_ALUMNO_NO_EXPONER',
    'Liceo 15',
    'Ciclo Básico',
    'Robótica y Python'
  ),
  (
    'cccccccc-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000005',
    'Sofía Gómez',
    '2010-09-21',
    null,
    false,
    'Prefiere ejercicios visuales de estructuras de datos.',
    'FING - UDELAR',
    'Ingeniería en Computación',
    'Programación 2'
  ),
  (
    'cccccccc-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111111',
    null,
    'Joaquín Silva',
    '2011-03-08',
    'Bvar. Artigas 1200, Parque Rodó',
    true,
    'Alumno exclusivo de Lucía Pérez.',
    null, null, null
  ),
  (
    'dddddddd-0000-4000-8000-000000000001',
    '22222222-2222-4222-8222-222222222222',
    null,
    'Lucas Tenant Dos',
    '2013-01-10',
    null,
    false,
    null,
    null, null, null
  )
on conflict (id) do nothing;

-- Tutor Carolina Gómez vinculada a Mateo y Sofía (1 tutor -> varios alumnos)
insert into public.vinculos_tutor_alumno (tenant_id, tutor_id, alumno_id, parentesco) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000004', 'cccccccc-0000-4000-8000-000000000001', 'madre'),
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000004', 'cccccccc-0000-4000-8000-000000000002', 'madre')
on conflict do nothing;

-- Alcance docente: Martín tiene a Mateo y Sofía; Lucía tiene a Joaquín
insert into public.docentes_alumnos (tenant_id, docente_id, alumno_id) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001'),
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000002'),
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000003', 'cccccccc-0000-4000-8000-000000000003')
on conflict do nothing;

-- 5. Períodos lectivos (semestres) y feriados Uruguay
insert into public.periodos_lectivos (id, tenant_id, nombre, inicio, fin) values
  ('eeeeeeee-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Semestre 2 · 2026', '2026-08-01', '2027-02-28'),
  ('eeeeeeee-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Semestre 1 · 2027', '2027-03-01', '2027-07-31')
on conflict (id) do nothing;

insert into public.feriados (tenant_id, fecha, nombre) values
  ('11111111-1111-4111-8111-111111111111', '2026-12-25', 'Navidad'),
  ('11111111-1111-4111-8111-111111111111', '2027-01-01', 'Año Nuevo'),
  ('11111111-1111-4111-8111-111111111111', '2027-05-01', 'Día de los Trabajadores'),
  ('11111111-1111-4111-8111-111111111111', '2027-07-18', 'Jura de la Constitución')
on conflict do nothing;

-- 6. Planes de alumnos
insert into public.planes_alumno (id, tenant_id, alumno_id, periodo_id, tipo, horas_incluidas, precio, moneda, vence_en, estado, creado_por) values
  ('f1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-000000000001', 'pack', 8.00, 6400, 'UYU', '2027-02-28', 'activo', 'aaaaaaaa-0000-4000-8000-000000000001'),
  ('f1000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000002', 'eeeeeeee-0000-4000-8000-000000000001', 'pack', 4.00, 3400, 'UYU', '2027-02-28', 'activo', 'aaaaaaaa-0000-4000-8000-000000000001'),
  ('f2000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'dddddddd-0000-4000-8000-000000000001', null, 'pack', 4.00, 3200, 'UYU', '2027-03-31', 'activo', 'bbbbbbbb-0000-4000-8000-000000000001')
on conflict (id) do nothing;

-- 7. Clases de ejemplo
insert into public.clases (
  id, tenant_id, docente_id, alumno_id, plan_id,
  inicio_at, fin_at, modalidad, ubicacion_o_url, estado,
  tema_visto, tarea_asignada, observacion_visible, nota_interna, creado_por
) values
  (
    'c1000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000002',
    'cccccccc-0000-4000-8000-000000000001',
    'f1000000-0000-4000-8000-000000000001',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' - interval '1 day' + interval '17 hours',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' - interval '1 day' + interval '18 hours 30 minutes',
    'sede',
    null,
    'realizada',
    'Condicionales y bucles en Python',
    'Resolver 3 ejercicios de ciclos while.',
    'Excelente avance con condicionales y bucles.',
    'SECRETO_INTERNO_DOCENTE_NO_EXPONER',
    'aaaaaaaa-0000-4000-8000-000000000002'
  ),
  (
    'c1000000-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000002',
    'cccccccc-0000-4000-8000-000000000001',
    'f1000000-0000-4000-8000-000000000001',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '1 day' + interval '17 hours',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '1 day' + interval '18 hours',
    'domicilio',
    null,
    'agendada',
    null, null, null, null,
    'aaaaaaaa-0000-4000-8000-000000000002'
  ),
  (
    'c1000000-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000002',
    'cccccccc-0000-4000-8000-000000000002',
    'f1000000-0000-4000-8000-000000000002',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' - interval '3 days' + interval '15 hours',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' - interval '3 days' + interval '18 hours',
    'online',
    'https://zoom.us/j/999111222',
    'realizada',
    'Árboles binarios de búsqueda (ABB)',
    'Practicar inserción y recorrido in-orden.',
    'Buen dominio de recursión en árboles.',
    'Reforzar casos borde de eliminación.',
    'aaaaaaaa-0000-4000-8000-000000000002'
  ),
  (
    'c1000000-0000-4000-8000-000000000004',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000002',
    'cccccccc-0000-4000-8000-000000000002',
    'f1000000-0000-4000-8000-000000000002',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '2 days' + interval '19 hours',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '2 days' + interval '20 hours',
    'online',
    'https://zoom.us/j/999111222',
    'agendada',
    null, null, null, null,
    'aaaaaaaa-0000-4000-8000-000000000002'
  ),
  (
    'c1000000-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000003',
    'cccccccc-0000-4000-8000-000000000003',
    null,
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '3 days' + interval '16 hours',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '3 days' + interval '17 hours',
    'sede',
    null,
    'agendada',
    null, null, null, null,
    'aaaaaaaa-0000-4000-8000-000000000003'
  ),
  (
    'c2000000-0000-4000-8000-000000000001',
    '22222222-2222-4222-8222-222222222222',
    'bbbbbbbb-0000-4000-8000-000000000001',
    'dddddddd-0000-4000-8000-000000000001',
    'f2000000-0000-4000-8000-000000000001',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '1 day' + interval '10 hours',
    date_trunc('day', now() at time zone 'America/Montevideo') at time zone 'America/Montevideo' + interval '1 day' + interval '11 hours',
    'sede',
    null,
    'agendada',
    null, null, null, 'Nota Tenant 2',
    'bbbbbbbb-0000-4000-8000-000000000001'
  )
on conflict (id) do nothing;

-- 8. Movimientos iniciales en ledger_horas (inmutable)
--    Mateo: +8.00 - 1.50 = 6.50 h · Sofía: +4.00 - 3.00 = 1.00 h
insert into public.ledger_horas (
  id, tenant_id, alumno_id, plan_id, clase_id, tipo_movimiento, horas_delta, motivo, creado_por
) values
  ('1ed00000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', null, 'CREDITO_PACK', 8.00, 'Pack inicial 8 horas', 'aaaaaaaa-0000-4000-8000-000000000001'),
  ('1ed00000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', 'DEBITO_CLASE', -1.50, 'Clase realizada: Condicionales y bucles', 'aaaaaaaa-0000-4000-8000-000000000002'),
  ('1ed00000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000002', 'f1000000-0000-4000-8000-000000000002', null, 'CREDITO_PACK', 4.00, 'Pack inicial 4 horas', 'aaaaaaaa-0000-4000-8000-000000000001'),
  ('1ed00000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000002', 'f1000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-000000000003', 'DEBITO_CLASE', -3.00, 'Clase realizada: Árboles binarios de búsqueda', 'aaaaaaaa-0000-4000-8000-000000000002'),
  ('1ed00000-0000-4000-8000-000000000005', '22222222-2222-4222-8222-222222222222', 'dddddddd-0000-4000-8000-000000000001', 'f2000000-0000-4000-8000-000000000001', null, 'CREDITO_PACK', 4.00, 'Pack Tenant 2', 'bbbbbbbb-0000-4000-8000-000000000001')
on conflict (id) do nothing;

-- 9. Catálogo completo de las 11 mini-apps portadas desde legacy/ (Fase 4)
insert into public.recursos_apps (id, tenant_id, titulo, descripcion, tipo, url_o_ruta, categoria, activo) values
  ('a9900000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Visualizador de Algoritmos', 'Árbol Binario de Búsqueda (ABB), Lista Enlazada, Ordenamiento y Búsqueda Binaria interactivos.', 'mini_app', '/apps/algoritmos/index.html', 'Algoritmos', true),
  ('a9900000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'TAD Pila (LIFO)', 'Simulador visual de apilar, desapilar y puntero tope en O(1) con código C/C++.', 'mini_app', '/apps/tad-pila/index.html', 'Estructuras', true),
  ('a9900000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'Ordenamiento con Cartas Españolas', 'Burbuja, Selección, Inserción, QuickSort y Merge Sort paso a paso con debugger en vivo.', 'mini_app', '/apps/ordenamiento-cartas/index.html', 'Algoritmos', true),
  ('a9900000-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'Búsqueda Binaria con Cartas', 'Visualizá los punteros IZQ, MEDIO y DER en O(log n) con debugger flotante.', 'mini_app', '/apps/busqueda-binaria-cartas/index.html', 'Algoritmos', true),
  ('a9900000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'PseudoUY (PSeInt Online)', 'Editor y ejecutor de pseudocódigo en español compatible con PSeInt y traducción a JS.', 'mini_app', '/apps/pseint/index.html', 'Programación', true),
  ('a9900000-0000-4000-8000-000000000006', '11111111-1111-4111-8111-111111111111', 'Tabla Comparativa de TADs', 'Compará caso promedio y peor caso de Lista, Lista Ordenada, ABB, HashTable, Cola y Pila.', 'mini_app', '/apps/tabla-tad/index.html', 'Estructuras', true),
  ('a9900000-0000-4000-8000-000000000007', '11111111-1111-4111-8111-111111111111', 'TAD Cola (FIFO)', 'Simulador de encolar por fondo y desencolar por frente con punteros en O(1).', 'mini_app', '/apps/tad-cola/index.html', 'Estructuras', true),
  ('a9900000-0000-4000-8000-000000000008', '11111111-1111-4111-8111-111111111111', 'TAD Lista Ordenada', 'Inserción, búsqueda y eliminación manteniendo siempre el orden creciente.', 'mini_app', '/apps/tad-lista-ordenada/index.html', 'Estructuras', true),
  ('a9900000-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111', 'TAD HashTable (Cubetas)', 'Hash abierto con cubetas, función h(x) = |x| % M y manejo visual de colisiones.', 'mini_app', '/apps/tad-hashtable/index.html', 'Estructuras', true),
  ('a9900000-0000-4000-8000-000000000010', '11111111-1111-4111-8111-111111111111', 'Sandbox de Algoritmos (JS)', 'Editor y consola JavaScript con ejemplos listos de búsqueda binaria, factorial y burbuja.', 'mini_app', '/apps/sandbox-js/index.html', 'Programación', true),
  ('a9900000-0000-4000-8000-000000000011', '11111111-1111-4111-8111-111111111111', 'Conversor Numérico', 'Convertí en tiempo real entre Decimal (base 10), Binario (base 2) y Hexadecimal (base 16).', 'mini_app', '/apps/conversor-numerico/index.html', 'Herramientas', true)
on conflict (id) do nothing;

-- 9b. Asignaciones demo de mini-apps para Mateo (asignadas por docente Martín)
insert into public.asignaciones_recursos (
  id, tenant_id, alumno_id, recurso_id, clase_id, estado, asignado_por
) values
  ('a8800000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001', 'a9900000-0000-4000-8000-000000000003', null, 'pendiente', 'aaaaaaaa-0000-4000-8000-000000000002'),
  ('a8800000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001', 'a9900000-0000-4000-8000-000000000001', null, 'en_curso', 'aaaaaaaa-0000-4000-8000-000000000002')
on conflict (id) do nothing;

-- 10. Disponibilidad semanal demo del docente Martín (L-D 07:00-23:00 Zoom/Domicilio y L-V 07:00-12:00 En casa/Sede)
insert into public.disponibilidad_docente (tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades)
select '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000002', d, '07:00'::time, '23:00'::time,
       array['online', 'domicilio']::public.modalidad_clase[]
from generate_series(1, 7) as d;

insert into public.disponibilidad_docente (tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades)
select '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000002', d, '07:00'::time, '12:00'::time,
       array['sede']::public.modalidad_clase[]
from generate_series(1, 5) as d;
