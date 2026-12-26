begin;
select plan(7);

create function pg_temp.como_usuario(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text,
    true
  );
end $$;

-- 1. Docente agenda clase online para Sofía (saldo 1.00 h) y domicilio para Mateo
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002');

select is(
  (public.agendar_clase(
    'cccccccc-0000-4000-8000-000000000002',
    now() + interval '20 days',
    60,
    'online',
    'https://meet.google.com/clase-nueva'
  )) ->> 'modalidad',
  'online',
  'agendar_clase crea clase online correctamente'
);

select is(
  (public.agendar_clase(
    'cccccccc-0000-4000-8000-000000000001',
    now() + interval '25 days',
    60,
    'domicilio'
  )) ->> 'alerta_saldo_bajo',
  'false',
  'agendar_clase crea clase domicilio para Mateo'
);

-- 2. Choque con buffer de 30 min -> error claro SOLAPE_HORARIO (23P01)
select throws_ok(
  $$
    select public.agendar_clase(
      'cccccccc-0000-4000-8000-000000000002',
      now() + interval '25 days 1 hour 15 minutes',
      60,
      'sede'
    )
  $$,
  '23P01',
  null,
  'agendar_clase rechaza solape dentro del buffer de 30 min tras clase domicilio'
);

-- 3. Tutor NO puede agendar clases
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000004');
select throws_ok(
  $$
    select public.agendar_clase(
      'cccccccc-0000-4000-8000-000000000001',
      now() + interval '30 days',
      60,
      'sede'
    )
  $$,
  '42501',
  null,
  'tutor no puede invocar agendar_clase'
);

-- 4. portal_proximas_clases devuelve clases de sus hijos con URL/sede pero sin exponer domicilio literal ni nota_interna
select is(
  (select count(*)::int from public.portal_proximas_clases() where alumno_id = 'cccccccc-0000-4000-8000-000000000001'),
  2,
  'tutor ve próximas clases de Mateo en portal_proximas_clases'
);

-- 5. Post-clase descuenta DEBITO_CLASE exactamente una vez
select pg_temp.como_usuario('aaaaaaaa-0000-4000-8000-000000000002');
select is(
  (public.registrar_post_clase(
    'c1000000-0000-4000-8000-000000000002',
    'realizada',
    'Funciones y listas en Python',
    'Ejercicios 1 al 5',
    'Muy buena participación',
    'Nota privada docente'
  )) ->> 'horas_descontadas',
  '1.00',
  'registrar_post_clase marca realizada y descuenta 1.00 h'
);

select throws_ok(
  $$
    select public.registrar_post_clase(
      'c1000000-0000-4000-8000-000000000002',
      'realizada',
      'Segundo intento'
    )
  $$,
  '22023',
  null,
  'registrar_post_clase no permite descontar dos veces la misma clase'
);

select * from finish();
rollback;
