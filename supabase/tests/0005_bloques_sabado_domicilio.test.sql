-- =============================================================================
-- 0005_bloques_sabado_domicilio.test.sql · Suite pgTAP Bloques 30m, L-S y Domicilio
-- Verifica mínimo 2 h en domicilio, duraciones de 60..240 min en pasos de 30m,
-- horario L-S 07:00–23:00 (Zoom/Domicilio), L-V 07:00–12:00 (En casa / Sede),
-- reserva a las 07:00 AM (incluyendo domicilio), buffer ±30 min y cobertura contigua.
-- =============================================================================
begin;
select plan(16);

create function pg_temp.como_usuario(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text,
    true
  );
end $$;

create function pg_temp.como_postgres() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Próximo lunes >= hoy + 21 días (en America/Montevideo)
create function pg_temp.lunes_futuro() returns date language sql immutable as $$
  select ((now() at time zone 'America/Montevideo')::date + 21
    + ((8 - extract(isodow from ((now() at time zone 'America/Montevideo')::date + 21))::int) % 7))
$$;

-- Sábado de esa semana futura (+5 días)
create function pg_temp.sabado_futuro() returns date language sql immutable as $$
  select pg_temp.lunes_futuro() + 5
$$;

-- -----------------------------------------------------------------------------
-- 1. Mínimo obligatorio de 2 h (120 min) para domicilio y rango 60..240 en pasos 30m
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor (Mateo con domicilio validado)

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.sabado_futuro())::text || 'T18:00:00-03:00')::timestamptz,
      60,
      'domicilio',
      null,
      'cccccccc-0000-4000-8000-000000000001'
    )
  $$,
  '22023',
  null,
  'domicilio rechaza duración de 60 min (mínimo 2 h)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.sabado_futuro())::text || 'T18:00:00-03:00')::timestamptz,
      90,
      'domicilio',
      null,
      'cccccccc-0000-4000-8000-000000000001'
    )
  $$,
  '22023',
  null,
  'domicilio rechaza duración de 90 min (mínimo 2 h)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.sabado_futuro())::text || 'T10:00:00-03:00')::timestamptz,
      30,
      'online',
      null,
      'cccccccc-0000-4000-8000-000000000002'
    )
  $$,
  '22023',
  null,
  'rechaza duración de 30 min (mínimo 60 min)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.sabado_futuro())::text || 'T10:00:00-03:00')::timestamptz,
      270,
      'online',
      null,
      'cccccccc-0000-4000-8000-000000000002'
    )
  $$,
  '22023',
  null,
  'rechaza duración de 270 min (máximo 240 min)'
);

-- -----------------------------------------------------------------------------
-- 2. Reglas L-S 07:00–23:00 (Zoom/Domicilio) y L-V 07:00–12:00 (En casa / Sede)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select is(
  (public.portal_agendar_clase(
    ((pg_temp.lunes_futuro())::text || 'T07:00:00-03:00')::timestamptz,
    60,
    'sede'
  )) ->> 'modalidad',
  'sede',
  'lunes permite En casa / sede a las 07:00 (07:00–08:00)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.lunes_futuro())::text || 'T12:00:00-03:00')::timestamptz,
      60,
      'sede'
    )
  $$,
  '22023',
  null,
  'lunes rechaza En casa / sede a las 12:00 (solo 07:00–12:00)'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.sabado_futuro())::text || 'T08:00:00-03:00')::timestamptz,
      60,
      'sede'
    )
  $$,
  '22023',
  null,
  'sábado rechaza En casa / sede (solo lunes a viernes)'
);

select is(
  (public.portal_agendar_clase(
    ((pg_temp.sabado_futuro())::text || 'T07:00:00-03:00')::timestamptz,
    60,
    'online'
  )) ->> 'modalidad',
  'online',
  'sábado permite Zoom / online a las 07:00 (07:00–08:00)'
);

select is(
  (public.portal_agendar_clase(
    ((pg_temp.sabado_futuro())::text || 'T13:00:00-03:00')::timestamptz,
    150,
    'online'
  )) ->> 'modalidad',
  'online',
  'online permite reserva de 150 min (2,5 h en bloques de 30 min)'
);

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor (Mateo)

select is(
  (public.portal_agendar_clase(
    ((pg_temp.lunes_futuro() + 1)::text || 'T07:00:00-03:00')::timestamptz,
    120,
    'domicilio',
    null,
    'cccccccc-0000-4000-8000-000000000001'
  )) ->> 'ubicacion_o_url',
  'En tu domicilio registrado',
  'martes permite domicilio a las 07:00 AM (07:00–09:00, margen 06:30–09:30)'
);

select is(
  (public.portal_agendar_clase(
    ((pg_temp.sabado_futuro() + 7)::text || 'T07:00:00-03:00')::timestamptz,
    120,
    'domicilio',
    null,
    'cccccccc-0000-4000-8000-000000000001'
  )) ->> 'ubicacion_o_url',
  'En tu domicilio registrado',
  'sábado permite domicilio a las 07:00 AM (07:00–09:00)'
);

-- -----------------------------------------------------------------------------
-- 3. Domicilio 18:00–20:00 (120 min) bloquea buffer ±30 min (17:30–20:30)
-- -----------------------------------------------------------------------------
select is(
  (public.portal_agendar_clase(
    ((pg_temp.sabado_futuro())::text || 'T18:00:00-03:00')::timestamptz,
    120,
    'domicilio',
    null,
    'cccccccc-0000-4000-8000-000000000001'
  )) ->> 'ubicacion_o_url',
  'En tu domicilio registrado',
  'sábado permite domicilio de 2 h (18:00–20:00) para Mateo'
);

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.sabado_futuro())::text || 'T17:00:00-03:00')::timestamptz,
      60,
      'online'
    )
  $$,
  '23P01',
  null,
  'online 17:00–18:00 choca con el buffer previo (17:30) de domicilio 18:00–20:00'
);

select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.sabado_futuro())::text || 'T20:00:00-03:00')::timestamptz,
      60,
      'online'
    )
  $$,
  '23P01',
  null,
  'online 20:00–21:00 choca con el buffer posterior (20:30) de domicilio 18:00–20:00'
);

select is(
  (public.portal_agendar_clase(
    ((pg_temp.sabado_futuro())::text || 'T20:30:00-03:00')::timestamptz,
    150,
    'online'
  )) ->> 'modalidad',
  'online',
  'online 20:30–23:00 (150 min) permitido exactamente al terminar el buffer posterior'
);

-- -----------------------------------------------------------------------------
-- 4. Cobertura contigua entre franjas adyacentes (07:00–12:00 + 12:00–18:00)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002'); -- docente Martín
select public.guardar_disponibilidad_docente(
  '[
    {"dia_semana":7,"hora_inicio":"07:00","hora_fin":"12:00","modalidades":["online"]},
    {"dia_semana":7,"hora_inicio":"12:00","hora_fin":"18:00","modalidades":["online"]}
  ]'::jsonb
);

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia
select is(
  (public.portal_agendar_clase(
    ((pg_temp.lunes_futuro() + 6)::text || 'T11:30:00-03:00')::timestamptz,
    90,
    'online'
  )) ->> 'modalidad',
  'online',
  'permite cruzar de 11:30 a 13:00 cuando existen franjas contiguas 07–12 y 12–18'
);

select * from finish();
rollback;
