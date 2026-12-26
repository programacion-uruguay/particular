begin;
select plan(6);

-- 1. Nuevo usuario creado en auth.users queda activo automáticamente como alumno
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token,
  created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  '99999999-0000-4000-8000-000000000099',
  'authenticated', 'authenticated',
  'nuevo.google@gmail.com', '', now(),
  '{"provider":"google","providers":["google"]}'::jsonb,
  '{"full_name":"Nuevo Alumno Google"}'::jsonb,
  '', '', '', '', '', '', '', '', now(), now()
);

select is(
  (select rol::text from public.perfiles where id = '99999999-0000-4000-8000-000000000099'),
  'alumno',
  'nuevo usuario Google nace directamente con rol alumno'
);
select is(
  (select activo from public.perfiles where id = '99999999-0000-4000-8000-000000000099'),
  true,
  'nuevo usuario Google nace activo = true sin esperar aprobación'
);
select is(
  (select count(*)::int from public.alumnos where perfil_id = '99999999-0000-4000-8000-000000000099'),
  1,
  'nuevo usuario Google tiene su fila en public.alumnos creada automáticamente'
);

-- 2. Como ese alumno, completar_registro_alumno guarda instituto, carrera y curso
select set_config('role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '99999999-0000-4000-8000-000000000099', 'role', 'authenticated')::text,
  true
);

select throws_ok(
  $$ select public.completar_registro_alumno('A', 'Ing', 'P1') $$,
  '22023',
  null,
  'completar_registro_alumno rechaza campos demasiado cortos'
);

select is(
  (public.completar_registro_alumno('ORT Uruguay', 'Ingeniería en Sistemas', 'Algoritmos y Estructuras', null)) ->> 'instituto',
  'ORT Uruguay',
  'completar_registro_alumno guarda instituto, carrera y curso'
);

select is(
  (public.mi_perfil()) ->> 'curso',
  'Algoritmos y Estructuras',
  'mi_perfil() devuelve el curso cargado por el alumno'
);

select * from finish();
rollback;
