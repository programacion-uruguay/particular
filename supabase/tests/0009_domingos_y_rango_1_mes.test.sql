-- =============================================================================
-- 0009_domingos_y_rango_1_mes.test.sql
-- Verifica domingos (Zoom y Domicilio permitidos, En casa rechazado) y
-- límite máximo de reserva al mes actual y el siguiente.
-- =============================================================================

begin;
select plan(4);

create or replace function pg_temp.domingo_futuro() returns date
language sql stable as $$
  select (
    (now() at time zone 'America/Montevideo')::date
    + ((7 - extract(isodow from (now() at time zone 'America/Montevideo')::date)::int) % 7)
    + 7
  )::date;
$$;

-- Habilitar dirección validada para Sofía solo dentro de esta transacción de prueba
update public.alumnos
   set direccion_domicilio = 'Av. Italia 2500, Montevideo',
       direccion_validada = true
 where perfil_id = 'aaaaaaaa-0000-4000-8000-000000000005';

-- Autenticar como Sofía (alumno)
select set_config('request.jwt.claims', json_build_object(
  'sub', 'aaaaaaaa-0000-4000-8000-000000000005',
  'role', 'authenticated',
  'email', 'sofia@profe.dev'
)::text, true);
set local role authenticated;

-- 1. Domingo Zoom (online) permitido
select is(
  (public.portal_agendar_clase(
    ((pg_temp.domingo_futuro())::text || 'T10:00:00-03:00')::timestamptz,
    60,
    'online'
  )) ->> 'modalidad',
  'online',
  'domingo permite reservar por Zoom (online)'
);

-- 2. Domingo Domicilio (min 2h) permitido
select is(
  (public.portal_agendar_clase(
    ((pg_temp.domingo_futuro())::text || 'T15:00:00-03:00')::timestamptz,
    120,
    'domicilio'
  )) ->> 'modalidad',
  'domicilio',
  'domingo permite reservar a domicilio (2 h)'
);

-- 3. Domingo En casa (sede) rechazado
select throws_ok(
  $$
    select public.portal_agendar_clase(
      ((pg_temp.domingo_futuro())::text || 'T09:00:00-03:00')::timestamptz,
      60,
      'sede'
    )
  $$,
  '22023',
  null,
  'domingo rechaza modalidad en casa (sede)'
);

-- 4. Fecha más allá del mes siguiente rechazada
select throws_ok(
  $$
    select public.portal_agendar_clase(
      (
        ((date_trunc('month', (now() at time zone 'America/Montevideo')) + interval '2 months' + interval '5 days')::date)::text
        || 'T10:00:00-03:00'
      )::timestamptz,
      60,
      'online'
    )
  $$,
  '22023',
  null,
  'rechaza fechas más allá de un mes adelante'
);

select * from finish();
rollback;
