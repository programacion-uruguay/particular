-- =============================================================================
-- 0004_almanaque_agenda_alumno.test.sql · Suite pgTAP Almanaque y Portal
-- Verifica disponibilidad pública sin PII, aislamiento de portal, reservas
-- autogestionadas por alumno/tutor (incluyendo buffer y feriados), horarios
-- semanales del docente y carga de enlaces online.
-- =============================================================================
begin;
select plan(23);

create function pg_temp.como_usuario(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text,
    true
  );
end $$;

create function pg_temp.como_anon() returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}'::text, true);
end $$;

create function pg_temp.como_postgres() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Fecha determinística: próximo lunes >= hoy + 14 días (en America/Montevideo)
create function pg_temp.lunes_futuro() returns date language sql immutable as $$
  select ((now() at time zone 'America/Montevideo')::date + 14
    + ((8 - extract(isodow from ((now() at time zone 'America/Montevideo')::date + 14))::int) % 7))
$$;

-- Preparar feriado en el martes de esa semana futura
select pg_temp.como_postgres();
insert into public.feriados (tenant_id, fecha, nombre)
values ('11111111-1111-4111-8111-111111111111', pg_temp.lunes_futuro() + 1, 'Feriado de Prueba')
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 1. Disponibilidad pública (anon) sin PII
-- -----------------------------------------------------------------------------
select pg_temp.como_anon();

select ok(
  jsonb_array_length(
    (public.agenda_disponibilidad_publica(pg_temp.lunes_futuro(), pg_temp.lunes_futuro() + 6)) -> 'disponibilidad'
  ) >= 5,
  'anon recibe disponibilidad semanal de Martín (L-S 07:00-23:00)'
);

select ok(
  (public.agenda_disponibilidad_publica(
    (now() at time zone 'America/Montevideo')::date,
    (now() at time zone 'America/Montevideo')::date + 10
  ))::text !~* '(sofia|mateo|nota_interna|@profe\.dev|direccion_domicilio)',
  'agenda_disponibilidad_publica no expone nombres, emails, direcciones ni notas internas'
);

select ok(
  jsonb_array_length(
    (public.agenda_disponibilidad_publica(
      (now() at time zone 'America/Montevideo')::date,
      (now() at time zone 'America/Montevideo')::date + 10
    )) -> 'ocupados'
  ) >= 1,
  'agenda_disponibilidad_publica incluye bloques ocupados sanitizados'
);

select throws_ok(
  $$ select public.portal_disponibilidad(pg_temp.lunes_futuro(), pg_temp.lunes_futuro() + 6) $$,
  '42501',
  null,
  'anon no puede invocar portal_disponibilidad'
);

-- -----------------------------------------------------------------------------
-- 2. Contexto de agendamiento en portal (alumno y tutor)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia@profe.dev

select is(
  jsonb_array_length((public.portal_contexto_agendamiento()) -> 'alumnos'),
  1,
  'alumno ve exactamente su propia ficha en portal_contexto_agendamiento'
);

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor@profe.dev

select ok(
  jsonb_array_length((public.portal_contexto_agendamiento()) -> 'alumnos') = 2
  and (public.portal_contexto_agendamiento())::text !~* '(direccion_domicilio|notas_generales_internas|Bulevar Artigas|Av\. Rivera)',
  'tutor ve sus 2 alumnos vinculados sin exponer direcciones literales ni notas internas'
);

-- -----------------------------------------------------------------------------
-- 3. Autogestión de reservas (portal_agendar_clase)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

-- Reserva online válida sin url_online_default -> queda pendiente de link (null)
select is(
  (public.portal_agendar_clase(
    ((pg_temp.lunes_futuro())::text || 'T17:00:00-03:00')::timestamptz,
    60,
    'online'
  )) ->> 'modalidad',
  'online',
  'alumno agenda clase online en horario disponible aun sin url_online_default'
);

select ok(
  exists (
    select 1 from public.portal_proximas_clases()
    where inicio_at = ((pg_temp.lunes_futuro())::text || 'T17:00:00-03:00')::timestamptz
      and ubicacion_o_url is null
  ),
  'la clase online agendada por alumno aparece en portal_proximas_clases con ubicacion_o_url pendiente'
);

-- Guardar id de la clase online para probar actualizar_enlace_clase luego
create temp table pg_temp_ctx (clase_online_id uuid);
select pg_temp.como_postgres();
insert into pg_temp_ctx
select id from public.clases
where alumno_id = 'cccccccc-0000-4000-8000-000000000002'
  and inicio_at = ((pg_temp.lunes_futuro())::text || 'T17:00:00-03:00')::timestamptz
limit 1;

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro() + 3)::text || 'T17:00:00-03:00')::timestamptz,
      120,
      'domicilio'
    )
  $$,
  '23514',
  null,
  'alumno sin dirección validada no puede reservar a domicilio'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro() + 3)::text || 'T17:00:00-03:00')::timestamptz,
      60,
      'sede',
      null,
      'cccccccc-0000-4000-8000-000000000001'
    )
  $$,
  '42501',
  null,
  'alumno no puede reservar clases para otro alumno'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro())::text || 'T06:00:00-03:00')::timestamptz,
      60,
      'online'
    )
  $$,
  '22023',
  null,
  'rechaza horario fuera de la disponibilidad docente (06:00 UYT)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro() + 6)::text || 'T10:00:00-03:00')::timestamptz,
      60,
      'sede'
    )
  $$,
  '22023',
  null,
  'rechaza modalidad en casa los domingos (sede)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro())::text || 'T18:30:00-03:00')::timestamptz,
      45,
      'online'
    )
  $$,
  '22023',
  null,
  'rechaza duración no permitida (45 min)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      now() + interval '10 minutes',
      60,
      'online'
    )
  $$,
  '22023',
  null,
  'rechaza reserva con menos de 30 minutos de anticipación'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro() + 1)::text || 'T17:00:00-03:00')::timestamptz,
      60,
      'online'
    )
  $$,
  '22023',
  null,
  'rechaza reserva en día feriado'
);

-- Tutor reserva domicilio para Mateo el miércoles futuro a las 16:00 UYT (mínimo 2 h: 16:00–18:00)
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor

select is(
  (public.portal_agendar_clase(
    ((pg_temp.lunes_futuro() + 2)::text || 'T16:00:00-03:00')::timestamptz,
    120,
    'domicilio',
    null,
    'cccccccc-0000-4000-8000-000000000001'
  )) ->> 'ubicacion_o_url',
  'En tu domicilio registrado',
  'tutor reserva domicilio para Mateo sin exponer dirección literal en respuesta'
);

-- Choque con buffer de 30 min posterior a las 18:00 -> 18:15 rechazado (23P01)
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro() + 2)::text || 'T18:15:00-03:00')::timestamptz,
      60,
      'online'
    )
  $$,
  '23P01',
  null,
  'portal_agendar_clase rechaza solape dentro del buffer de 30 min tras clase a domicilio'
);

-- -----------------------------------------------------------------------------
-- 4. Permisos y acciones de docente/admin (disponibilidad y enlace online)
-- -----------------------------------------------------------------------------
select throws_ok(
  $$
    select public.guardar_disponibilidad_docente(
      '[{"dia_semana":1,"hora_inicio":"10:00","hora_fin":"12:00","modalidades":["online"]}]'::jsonb
    )
  $$,
  '42501',
  null,
  'alumno no puede modificar disponibilidad docente'
);

select throws_ok(
  $$
    select public.actualizar_enlace_clase(
      (select clase_online_id from pg_temp_ctx),
      'https://meet.google.com/no-permitido'
    )
  $$,
  '42501',
  null,
  'alumno no puede cambiar el enlace de videollamada'
);

-- Docente actualiza enlace de clase online agendada
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002'); -- docente Martín

select is(
  (public.actualizar_enlace_clase(
    (select clase_online_id from pg_temp_ctx),
    'https://meet.google.com/nuevo-enlace'
  )) ->> 'ubicacion_o_url',
  'https://meet.google.com/nuevo-enlace',
  'docente carga enlace https:// en clase online agendada'
);

-- Docente actualiza su disponibilidad semanal
select is(
  (public.guardar_disponibilidad_docente(
    '[
      {"dia_semana":1,"hora_inicio":"14:00","hora_fin":"20:00","modalidades":["online","sede"]},
      {"dia_semana":6,"hora_inicio":"09:00","hora_fin":"13:00","modalidades":["online","sede","domicilio"]}
    ]'::jsonb
  )) ->> 'total_bloques',
  '2',
  'docente guarda su disponibilidad semanal correctamente'
);

-- Admin configura url_online_default del tenant
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000001'); -- admin

select is(
  (public.guardar_disponibilidad_docente(
    '[{"dia_semana":5,"hora_inicio":"16:00","hora_fin":"19:00","modalidades":["online"]}]'::jsonb,
    'aaaaaaaa-0000-4000-8000-000000000002',
    'https://meet.google.com/sala-recurrente'
  )) ->> 'total_bloques',
  '1',
  'admin puede actualizar disponibilidad de docente y url_online_default'
);

-- Nueva reserva online de Sofía hereda automáticamente url_online_default
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select is(
  (public.portal_agendar_clase(
    ((pg_temp.lunes_futuro() + 4)::text || 'T16:00:00-03:00')::timestamptz,
    60,
    'online'
  )) ->> 'ubicacion_o_url',
  'https://meet.google.com/sala-recurrente',
  'reserva online del alumno hereda url_online_default configurada por el admin'
);

select * from finish();
rollback;
