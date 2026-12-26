-- =============================================================================
-- 0007_recursos_mini_apps.test.sql · Suite pgTAP Fase 4 (Mini-apps y RLS)
-- Verifica:
--   · Las 11 mini-apps activas en recursos_apps para el tenant principal
--   · Visibilidad de asignaciones por rol (tutor ve las de Mateo; Sofía no)
--   · Actualización de estado solo vía RPC portal_actualizar_estado_recurso
--   · Bloqueo de UPDATE directo sobre asignaciones_recursos
--   · Docente puede asignar/quitar mini-apps a su alumno, nunca a otro tenant
-- =============================================================================
begin;
select plan(10);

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

-- 1. Catálogo completo de 11 mini-apps activas en Tenant 1
select is(
  (
    select count(*)::int
    from public.recursos_apps
    where tenant_id = '11111111-1111-4111-8111-111111111111'
      and tipo = 'mini_app'
      and activo = true
  ),
  11,
  'Tenant 1 tiene exactamente 11 mini-apps activas en recursos_apps'
);

-- 2. Tutor Carolina ve las 2 asignaciones de Mateo mediante RPC segura
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004');

select is(
  (select count(*)::int from public.portal_asignaciones_recursos()),
  2,
  'Tutora Carolina ve las 2 asignaciones de Mateo vía portal_asignaciones_recursos()'
);

-- 3. Tutora Carolina no recibe PII sensible en el resultado de la RPC
select ok(
  (
    select coalesce(string_agg(row_to_json(t)::text, ','), '')
    from public.portal_asignaciones_recursos() t
  ) !~* 'Av\. Brasil|SECRETO_INTERNO|direccion_domicilio',
  'portal_asignaciones_recursos no expone domicilio ni notas internas'
);

-- 4. Tutora Carolina actualiza estado de una asignación de Mateo a completado
select is(
  (
    public.portal_actualizar_estado_recurso(
      'a8800000-0000-4000-8000-000000000001',
      'completado'::public.estado_recurso
    ) ->> 'estado'
  ),
  'completado',
  'Tutora Carolina puede marcar una asignación de Mateo como completado vía RPC'
);

-- 5. UPDATE directo sobre asignaciones_recursos sigue revocado para authenticated
select throws_ok(
  $$
    update public.asignaciones_recursos
    set estado = 'pendiente'
    where id = 'a8800000-0000-4000-8000-000000000001'
  $$,
  '42501',
  null,
  'UPDATE directo sobre asignaciones_recursos está revocado para authenticated'
);

-- 6. Sofía no ve las asignaciones de Mateo
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005');

select is(
  (select count(*)::int from public.portal_asignaciones_recursos()),
  0,
  'Sofía no ve las asignaciones de Mateo'
);

-- 7. Sofía recibe SIN_PERMISO al intentar actualizar una asignación ajena
select throws_ok(
  $$
    select public.portal_actualizar_estado_recurso(
      'a8800000-0000-4000-8000-000000000001',
      'en_curso'::public.estado_recurso
    )
  $$,
  '42501',
  'SIN_PERMISO',
  'Sofía no puede modificar el estado de una asignación de Mateo'
);

-- 8. Admin de Tenant 2 recibe SIN_PERMISO sobre asignación de Tenant 1
select pg_temp.como_usuario('bbbbbbbb-0000-4000-8000-000000000001');

select throws_ok(
  $$
    select public.portal_actualizar_estado_recurso(
      'a8800000-0000-4000-8000-000000000001',
      'en_curso'::public.estado_recurso
    )
  $$,
  '42501',
  'SIN_PERMISO',
  'Usuario de Tenant 2 no puede modificar asignaciones de Tenant 1'
);

-- 9. Docente Martín puede asignar y quitar una mini-app a su alumno Mateo
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002');

select lives_ok(
  $$
    insert into public.asignaciones_recursos (
      id, tenant_id, alumno_id, recurso_id, asignado_por
    ) values (
      'a8800000-0000-4000-8000-000000000099',
      '11111111-1111-4111-8111-111111111111',
      'cccccccc-0000-4000-8000-000000000001',
      'a9900000-0000-4000-8000-000000000009',
      'aaaaaaaa-0000-4000-8000-000000000002'
    );
    delete from public.asignaciones_recursos
    where id = 'a8800000-0000-4000-8000-000000000099';
  $$,
  'Docente Martín puede asignar y quitar una mini-app a su alumno Mateo'
);

-- 10. Docente Martín NO puede asignar mini-app a un alumno de Tenant 2
select throws_ok(
  $$
    insert into public.asignaciones_recursos (
      tenant_id, alumno_id, recurso_id, asignado_por
    ) values (
      '22222222-2222-4222-8222-222222222222',
      'dddddddd-0000-4000-8000-000000000001',
      'a9900000-0000-4000-8000-000000000009',
      'aaaaaaaa-0000-4000-8000-000000000002'
    )
  $$,
  '42501',
  null,
  'Docente Martín no puede asignar mini-apps a un alumno de otro tenant'
);

select * from finish();
rollback;
