-- =============================================================================
-- bootstrap_cloud.sql · Inicialización idempotente para Supabase Cloud
--
-- Cómo usarlo (en Supabase → SQL Editor):
--   1. Primero ejecutá completo `supabase/migrations/0001_init.sql`.
--   2. Creá tu usuario administrador en Authentication → Users → Add user
--      (marcando "Auto Confirm User").
--   3. Reemplazá abajo `REEMPLAZAR_CON_TU_EMAIL` por el email de ese usuario
--      y ejecutá este script.
-- =============================================================================

set search_path = public, extensions;

do $$
declare
  v_admin_email text := lower(trim('REEMPLAZAR_CON_TU_EMAIL'));
  v_tenant_id   uuid;
  v_admin_id    uuid;
begin
  if v_admin_email = '' or v_admin_email = lower('REEMPLAZAR_CON_TU_EMAIL') then
    raise exception 'Primero reemplazá REEMPLAZAR_CON_TU_EMAIL por el correo de tu usuario admin.';
  end if;

  -- 1. Crear o reutilizar el tenant principal
  insert into public.tenants (
    nombre,
    slug,
    zona_horaria,
    moneda_base,
    minutos_cancelacion,
    buffer_traslado_min_default,
    direccion_sede,
    max_reprogramaciones
  ) values (
    'Tutorías Híbridas',
    'principal',
    'America/Montevideo',
    'UYU',
    60,
    30,
    'La Blanqueada, Montevideo',
    2
  )
  on conflict (slug) do nothing;

  select id into v_tenant_id
  from public.tenants
  where slug = 'principal';

  -- 2. Buscar el usuario admin en auth.users
  select id into v_admin_id
  from auth.users
  where lower(email) = v_admin_email
  limit 1;

  if v_admin_id is null then
    raise exception 'No se encontró el usuario "%" en Authentication → Users. Crealo primero (con Auto Confirm User) y volvé a ejecutar este script.', v_admin_email;
  end if;

  -- 3. Asegurar y activar su perfil como admin del tenant principal
  insert into public.perfiles (id, email, nombre_completo, tenant_id, rol, activo)
  values (
    v_admin_id,
    v_admin_email,
    split_part(v_admin_email, '@', 1),
    v_tenant_id,
    'admin',
    true
  )
  on conflict (id) do update set
    tenant_id = v_tenant_id,
    rol       = 'admin',
    activo    = true;

  -- 4. Cargar 2 semestres iniciales solo si el tenant aún no tiene períodos
  --    (no se usa ON CONFLICT porque periodos_lectivos usa EXCLUDE USING GIST)
  if not exists (
    select 1 from public.periodos_lectivos where tenant_id = v_tenant_id
  ) then
    insert into public.periodos_lectivos (tenant_id, nombre, inicio, fin) values
      (v_tenant_id, 'Semestre 2 · 2026', '2026-08-01', '2027-02-28'),
      (v_tenant_id, 'Semestre 1 · 2027', '2027-03-01', '2027-07-31');
  end if;

  -- 5. Cargar disponibilidad semanal inicial si el tenant aún no tiene horarios
  if not exists (
    select 1 from public.disponibilidad_docente where tenant_id = v_tenant_id
  ) then
    insert into public.disponibilidad_docente (
      tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
    )
    select v_tenant_id, v_admin_id, d, '15:00'::time, '21:00'::time,
           array['online', 'sede', 'domicilio']::public.modalidad_clase[]
    from generate_series(1, 5) as d;

    insert into public.disponibilidad_docente (
      tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
    ) values
      (
        v_tenant_id, v_admin_id, 6, '07:00'::time, '23:00'::time,
        array['online', 'domicilio']::public.modalidad_clase[]
      ),
      (
        v_tenant_id, v_admin_id, 6, '08:00'::time, '12:00'::time,
        array['sede']::public.modalidad_clase[]
      );
  end if;

  raise notice 'Bootstrap completado: tenant_id=% · admin=% (%)', v_tenant_id, v_admin_email, v_admin_id;
end $$;
