-- =============================================================================
-- 0006_zoom_metadata.test.sql · Suite pgTAP Metadatos Zoom y Privacidad
-- Verifica columnas Zoom/Calendar en clases y que portal_proximas_clases()
-- exponga zoom_meeting_id y zoom_passcode sin filtrar direcciones ni notas.
-- =============================================================================
begin;
select plan(4);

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

select pg_temp.como_postgres();

-- Insertar clase online con metadatos Zoom + Calendar
insert into public.clases (
  id, tenant_id, docente_id, alumno_id, inicio_at, fin_at, modalidad,
  ubicacion_o_url, zoom_meeting_id, zoom_numeric_id, zoom_passcode,
  google_calendar_event_id, nota_interna
) values (
  'c9990000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'aaaaaaaa-0000-4000-8000-000000000002',
  'cccccccc-0000-4000-8000-000000000002',
  now() + interval '10 days',
  now() + interval '10 days 1 hour',
  'online',
  'https://zoom.us/j/1234567890?pwd=abc',
  '123 456 7890',
  '1234567890',
  '998877',
  'cal-evt-zoom-1',
  'NOTA_SECRETA_DOCENTE'
);

-- Insertar clase domicilio futura para Mateo
insert into public.clases (
  id, tenant_id, docente_id, alumno_id, inicio_at, fin_at, modalidad,
  google_calendar_event_id, nota_interna
) values (
  'c9990000-0000-4000-8000-000000000002',
  '11111111-1111-4111-8111-111111111111',
  'aaaaaaaa-0000-4000-8000-000000000002',
  'cccccccc-0000-4000-8000-000000000001',
  now() + interval '12 days',
  now() + interval '12 days 2 hours',
  'domicilio',
  'cal-evt-dom-1',
  'NOTA_SECRETA_DOM'
);

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia

select is(
  (select zoom_meeting_id from public.portal_proximas_clases() where clase_id = 'c9990000-0000-4000-8000-000000000001'),
  '123 456 7890',
  'portal_proximas_clases devuelve zoom_meeting_id para clase online'
);

select is(
  (select zoom_passcode from public.portal_proximas_clases() where clase_id = 'c9990000-0000-4000-8000-000000000001'),
  '998877',
  'portal_proximas_clases devuelve zoom_passcode para clase online'
);

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor

select is(
  (select ubicacion_o_url from public.portal_proximas_clases() where clase_id = 'c9990000-0000-4000-8000-000000000002'),
  'En tu domicilio registrado',
  'portal_proximas_clases sigue enmascarando el domicilio literal'
);

select ok(
  (select coalesce(string_agg(row_to_json(t)::text, ','), '') from public.portal_proximas_clases() t) !~* 'NOTA_SECRETA|google_calendar_event_id|zoom_numeric_id',
  'portal_proximas_clases no expone nota_interna, google_calendar_event_id ni zoom_numeric_id'
);

select * from finish();
rollback;
