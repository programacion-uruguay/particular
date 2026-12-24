-- =============================================================================
-- 0001_rls_and_rpc.test.sql · Suite pgTAP Fase 1
-- Verifica aislamiento multi-tenant, alcance docente, privacidad de menores,
-- usuarios pendientes, validación de modalidades/buffer, cancelar_clase,
-- revertir_cancelacion_tardia (RB-09) e inmutabilidad del ledger.
-- =============================================================================
begin;
select plan(33);

-- Helper para simular sesión JWT de un usuario autenticado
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

-- -----------------------------------------------------------------------------
-- 1. Aislamiento entre tenants (admin@profe.dev no ve filas de Tenant 2)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000001');

select is(
  (select count(*)::int from public.tenants),
  1,
  'admin Tenant 1 solo ve su propio tenant'
);
select is(
  (select count(*)::int from public.alumnos where tenant_id = '22222222-2222-4222-8222-222222222222'),
  0,
  'admin Tenant 1 ve 0 alumnos de Tenant 2'
);
select is(
  (select count(*)::int from public.clases where tenant_id = '22222222-2222-4222-8222-222222222222'),
  0,
  'admin Tenant 1 ve 0 clases de Tenant 2'
);
select is(
  (select count(*)::int from public.ledger_horas where tenant_id = '22222222-2222-4222-8222-222222222222'),
  0,
  'admin Tenant 1 ve 0 movimientos de ledger de Tenant 2'
);

-- -----------------------------------------------------------------------------
-- 2. Alcance docente (solo sus alumnos + alta con INSERT ... RETURNING)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002');

select is(
  (select count(*)::int from public.alumnos),
  2,
  'docente 1 solo ve sus 2 alumnos asignados (no ve al de docente 2)'
);
select is(
  (select count(*)::int from public.alumnos where id = 'cccccccc-0000-4000-8000-000000000003'),
  0,
  'docente 1 no ve alumno exclusivo de docente 2'
);

select lives_ok(
  $$
    insert into public.alumnos (tenant_id, nombre_completo, es_menor)
    values ('11111111-1111-4111-8111-111111111111', 'Alumno Nuevo Test', true)
  $$,
  'docente puede crear alumno y el trigger BEFORE INSERT lo vincula automáticamente'
);

select is(
  (select count(*)::int from public.alumnos where nombre_completo = 'Alumno Nuevo Test'),
  1,
  'docente ve inmediatamente al alumno recién creado'
);

-- -----------------------------------------------------------------------------
-- 3. Privacidad de menores y separación de columnas sensibles
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004'); -- tutor@profe.dev

select is(
  (select count(*)::int from public.alumnos),
  0,
  'tutor no tiene SELECT directo sobre public.alumnos (protege dirección y notas internas)'
);
select is(
  (select count(*)::int from public.clases),
  0,
  'tutor no tiene SELECT directo sobre public.clases (protege nota_interna)'
);
select is(
  (select saldo_horas from public.vista_saldos_alumnos where alumno_id = 'cccccccc-0000-4000-8000-000000000001'),
  6.50::numeric(8,2),
  'tutor ve saldo correcto de Mateo (6.50 h) desde vista_saldos_alumnos'
);
select is(
  (select saldo_horas from public.vista_saldos_alumnos where alumno_id = 'cccccccc-0000-4000-8000-000000000002'),
  1.00::numeric(8,2),
  'tutor ve saldo correcto de Sofía (1.00 h) desde vista_saldos_alumnos'
);

select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000005'); -- sofia@profe.dev

select is(
  (select count(*)::int from public.alumnos),
  0,
  'alumno no tiene SELECT directo sobre public.alumnos'
);
select is(
  (select count(*)::int from public.clases),
  0,
  'alumno no tiene SELECT directo sobre public.clases'
);
select is(
  (select count(*)::int from public.vista_saldos_alumnos),
  1,
  'alumno solo ve su propio saldo en vista_saldos_alumnos (no ve el de Mateo)'
);

-- -----------------------------------------------------------------------------
-- 4. Usuario pendiente (aislamiento total y anti-escalamiento)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000006'); -- pendiente@profe.dev

select is(
  (select count(*)::int from public.perfiles),
  1,
  'usuario pendiente solo ve su propio perfil'
);
select is(
  (select count(*)::int from public.alumnos)
  + (select count(*)::int from public.clases)
  + (select count(*)::int from public.ledger_horas)
  + (select count(*)::int from public.tenants),
  0,
  'usuario pendiente ve 0 filas operativas'
);
select throws_ok(
  $$ update public.perfiles set rol = 'admin', activo = true where id = 'aaaaaaaa-0000-4000-8000-000000000006' $$,
  '42501',
  null,
  'usuario pendiente no puede auto-promoverse a admin'
);

-- -----------------------------------------------------------------------------
-- 5. Validaciones de modalidad y buffer anti-solape de traslado
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002');

select throws_ok(
  $$
    insert into public.clases (tenant_id, docente_id, alumno_id, inicio_at, fin_at, modalidad, ubicacion_o_url)
    values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-0000-4000-8000-000000000002',
      'cccccccc-0000-4000-8000-000000000002',
      now() + interval '10 days',
      now() + interval '10 days 1 hour',
      'online',
      'http://inseguro.example'
    )
  $$,
  '23514',
  null,
  'modalidad online exige URL https://'
);

select throws_ok(
  $$
    insert into public.clases (tenant_id, docente_id, alumno_id, inicio_at, fin_at, modalidad)
    values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-0000-4000-8000-000000000002',
      'cccccccc-0000-4000-8000-000000000002',
      now() + interval '10 days',
      now() + interval '10 days 1 hour',
      'domicilio'
    )
  $$,
  '23514',
  null,
  'modalidad domicilio exige direccion_validada = true'
);

-- Preparar clases de prueba para buffer y cancelación como postgres
select pg_temp.como_postgres();

insert into public.clases (id, tenant_id, docente_id, alumno_id, plan_id, inicio_at, fin_at, modalidad)
values (
  'c9000000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'aaaaaaaa-0000-4000-8000-000000000002',
  'cccccccc-0000-4000-8000-000000000001',
  'f1000000-0000-4000-8000-000000000001',
  now() + interval '15 days',
  now() + interval '15 days 1 hour',
  'domicilio'
);

-- Choca con el buffer de 30 min posterior (inicia 15 min después de terminar la clase domicilio)
select throws_ok(
  $$
    insert into public.clases (tenant_id, docente_id, alumno_id, inicio_at, fin_at, modalidad, ubicacion_o_url)
    values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-0000-4000-8000-000000000002',
      'cccccccc-0000-4000-8000-000000000002',
      (select fin_at + interval '15 minutes' from public.clases where id = 'c9000000-0000-4000-8000-000000000001'),
      (select fin_at + interval '75 minutes' from public.clases where id = 'c9000000-0000-4000-8000-000000000001'),
      'online',
      'https://meet.google.com/abc-defg-hij'
    )
  $$,
  '23P01',
  null,
  'anti-solape rechaza clase a 15 min del fin de una clase domicilio (buffer 30 min)'
);

-- Inicia exactamente al vencer el buffer de 30 min (rango [) permitido)
select lives_ok(
  $$
    insert into public.clases (tenant_id, docente_id, alumno_id, inicio_at, fin_at, modalidad, ubicacion_o_url)
    values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-0000-4000-8000-000000000002',
      'cccccccc-0000-4000-8000-000000000002',
      (select fin_at + interval '30 minutes' from public.clases where id = 'c9000000-0000-4000-8000-000000000001'),
      (select fin_at + interval '90 minutes' from public.clases where id = 'c9000000-0000-4000-8000-000000000001'),
      'online',
      'https://meet.google.com/abc-defg-hij'
    )
  $$,
  'permite clase exactamente a 30 min del fin de una clase domicilio'
);

-- -----------------------------------------------------------------------------
-- 6. cancelar_clase (61 min, 59 min y docente) + RB-09
-- -----------------------------------------------------------------------------
insert into public.clases (id, tenant_id, docente_id, alumno_id, plan_id, inicio_at, fin_at, modalidad, ubicacion_o_url)
values
  -- 61 min en el futuro (tutor cancela en término; Sofía y docente 2 para no solapar)
  (
    'c9000000-0000-4000-8000-000000000011',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000003',
    'cccccccc-0000-4000-8000-000000000002',
    'f1000000-0000-4000-8000-000000000002',
    now() + interval '61 minutes',
    now() + interval '121 minutes',
    'online',
    'https://zoom.us/j/111'
  ),
  -- 59 min en el futuro (tutor cancela fuera de término; docente 1 ejecuta RB-09)
  (
    'c9000000-0000-4000-8000-000000000012',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000002',
    'cccccccc-0000-4000-8000-000000000001',
    'f1000000-0000-4000-8000-000000000001',
    now() + interval '59 minutes',
    now() + interval '119 minutes',
    'online',
    'https://zoom.us/j/222'
  ),
  -- 15 min en el futuro (staff/admin cancela sin descuento; sin solapar con docentes)
  (
    'c9000000-0000-4000-8000-000000000013',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-0000-4000-8000-000000000001',
    'cccccccc-0000-4000-8000-000000000003',
    null,
    now() + interval '15 minutes',
    now() + interval '75 minutes',
    'sede',
    null
  );

-- Tutor cancela a 61 min -> en término, saldo sigue en 6.50
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004');
select is(
  (public.cancelar_clase('c9000000-0000-4000-8000-000000000011', 'Aviso con tiempo')) ->> 'estado',
  'cancelada_en_termino',
  'cancelar con 61 min -> cancelada_en_termino'
);

-- Tutor cancela a 59 min -> fuera de término, descuenta 1.00 h (saldo baja a 5.50)
select is(
  (public.cancelar_clase('c9000000-0000-4000-8000-000000000012', 'Sin tiempo')) ->> 'estado',
  'cancelada_fuera_termino',
  'cancelar con 59 min -> cancelada_fuera_termino'
);

-- Reversión RB-09: tutor NO puede revertir
select throws_ok(
  $$ select public.revertir_cancelacion_tardia('c9000000-0000-4000-8000-000000000012', 'Intento tutor') $$,
  '42501',
  null,
  'tutor no puede ejecutar RB-09'
);

-- Docente 1 revierte: primero motivo corto falla, luego motivo válido devuelve 1.00 h, doble reverso falla
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002');
select throws_ok(
  $$ select public.revertir_cancelacion_tardia('c9000000-0000-4000-8000-000000000012', 'ok') $$,
  '22023',
  null,
  'RB-09 exige motivo mínimo de 5 caracteres'
);
select is(
  (public.revertir_cancelacion_tardia('c9000000-0000-4000-8000-000000000012', 'Avisó por WhatsApp por urgencia médica')) ->> 'horas_devueltas',
  '1.00',
  'RB-09 inserta REVERSO_DOCENTE por 1.00 h'
);
select is(
  (select saldo_horas from public.vista_saldos_alumnos where alumno_id = 'cccccccc-0000-4000-8000-000000000001'),
  6.50::numeric(8,2),
  'saldo de Mateo vuelve a 6.50 h tras RB-09'
);
select throws_ok(
  $$ select public.revertir_cancelacion_tardia('c9000000-0000-4000-8000-000000000012', 'Segundo reverso inválido') $$,
  '22023',
  null,
  'RB-09 rechaza revertir dos veces la misma clase'
);

-- Staff/admin cancela con 15 min -> cancelada_docente (sin descuento)
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000001');
select is(
  (public.cancelar_clase('c9000000-0000-4000-8000-000000000013', 'Imprevisto docente')) ->> 'estado',
  'cancelada_docente',
  'staff/docente cancelando con 15 min -> cancelada_docente sin descuento'
);

-- -----------------------------------------------------------------------------
-- 7. Ledger inmutable (sin INSERT/UPDATE/DELETE directo como authenticated)
-- -----------------------------------------------------------------------------
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000001');
select throws_ok(
  $$ update public.ledger_horas set horas_delta = 99 where id = '1ed00000-0000-4000-8000-000000000001' $$,
  '42501',
  null,
  'UPDATE directo sobre ledger_horas rechazado'
);
select throws_ok(
  $$ delete from public.ledger_horas where id = '1ed00000-0000-4000-8000-000000000001' $$,
  '42501',
  null,
  'DELETE directo sobre ledger_horas rechazado'
);
select throws_ok(
  $$
    insert into public.ledger_horas (tenant_id, alumno_id, tipo_movimiento, horas_delta, motivo)
    values ('11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001', 'AJUSTE_MANUAL', 5, 'Ajuste prohibido')
  $$,
  '42501',
  null,
  'INSERT directo sobre ledger_horas rechazado para authenticated'
);

select * from finish();
rollback;
