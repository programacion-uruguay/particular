-- =============================================================================
-- 0008_portal_guardar_zoom.test.sql · Suite pgTAP RPC portal_guardar_enlace_zoom
-- Verifica:
--   · Alumno/tutor vinculado puede guardar enlace oficial zoom.us si está pendiente
--   · Alumno/tutor no puede sobrescribir un enlace ya existente
--   · Alumno/tutor no puede guardar dominios que no sean zoom.us
--   · Alumno ajeno recibe SIN_PERMISO (42501)
-- =============================================================================
begin;
select plan(6);

create function pg_temp.como_usuario(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text,
    true
  );
end $$;

create function pg_temp.lunes_futuro(p_semanas int) returns date language sql as $$
  select (
    date_trunc('week', (now() at time zone 'America/Montevideo')::date)::date
    + (p_semanas * 7)
  )::date;
$$;

-- Crear clase online pendiente real para Sofía (ubicacion_o_url queda NULL)
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select set_config(
  'test.clase_sofia',
  (
    public.portal_agendar_clase(
      ((pg_temp.lunes_futuro(3) + time '10:00') at time zone 'America/Montevideo'),
      60,
      'online'::public.modalidad_clase
    ) ->> 'clase_id'
  ),
  true
);

-- Crear clase online pendiente real para Mateo (vía tutora Carolina)
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor

select set_config(
  'test.clase_mateo',
  (
    public.portal_agendar_clase(
      ((pg_temp.lunes_futuro(3) + time '14:00') at time zone 'America/Montevideo'),
      60,
      'online'::public.modalidad_clase,
      null,
      'cccccccc-0000-4000-8000-000000000001'::uuid
    ) ->> 'clase_id'
  ),
  true
);

-- 1. Sofía no puede guardar un dominio distinto de zoom.us
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select throws_ok(
  format(
    $$select public.portal_guardar_enlace_zoom(%L::uuid, 'https://evil.example/room')$$,
    current_setting('test.clase_sofia')
  ),
  '22023',
  'URL_ZOOM_INVALIDA',
  'Alumno no puede guardar URLs fuera de zoom.us'
);

-- 2. Sofía sí puede guardar enlace oficial de Zoom cuando está pendiente
select is(
  (
    public.portal_guardar_enlace_zoom(
      current_setting('test.clase_sofia')::uuid,
      'https://us05web.zoom.us/j/999888777?pwd=abc',
      '999 888 777',
      '999888777',
      'abc123',
      'evt-zoom-999'
    ) ->> 'ubicacion_o_url'
  ),
  'https://us05web.zoom.us/j/999888777?pwd=abc',
  'Alumno puede guardar enlace oficial zoom.us cuando estaba pendiente'
);

-- 3. Sofía NO puede sobrescribir un enlace que ya quedó cargado
select throws_ok(
  format(
    $$select public.portal_guardar_enlace_zoom(%L::uuid, 'https://us05web.zoom.us/j/111222333?pwd=xyz')$$,
    current_setting('test.clase_sofia')
  ),
  '42501',
  'ENLACE_YA_CONFIGURADO',
  'Alumno no puede sobrescribir un enlace de Zoom ya cargado'
);

-- 4. Sofía NO puede guardar enlace en la clase de Mateo
select throws_ok(
  format(
    $$select public.portal_guardar_enlace_zoom(%L::uuid, 'https://us05web.zoom.us/j/555666777?pwd=zzz')$$,
    current_setting('test.clase_mateo')
  ),
  '42501',
  'SIN_PERMISO',
  'Alumno no puede modificar clases ajenas'
);

-- 5. Tutora Carolina (vinculada a Mateo) sí puede guardar el enlace de Mateo
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor

select is(
  (
    public.portal_guardar_enlace_zoom(
      current_setting('test.clase_mateo')::uuid,
      'https://zoom.us/j/555666777?pwd=zzz',
      '555 666 777'
    ) ->> 'ubicacion_o_url'
  ),
  'https://zoom.us/j/555666777?pwd=zzz',
  'Tutora vinculada puede guardar enlace oficial de Zoom pendiente'
);

-- 6. Docente Martín SÍ puede actualizar el enlace ya cargado (si necesita cambiarlo)
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002'); -- docente

select is(
  (
    public.portal_guardar_enlace_zoom(
      current_setting('test.clase_sofia')::uuid,
      'https://us05web.zoom.us/j/123123123?pwd=new'
    ) ->> 'ubicacion_o_url'
  ),
  'https://us05web.zoom.us/j/123123123?pwd=new',
  'Docente puede reemplazar un enlace existente mediante la RPC'
);

select * from finish();
rollback;
