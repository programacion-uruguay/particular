-- =============================================================================
-- 0002_autoregistro_alumno.sql
-- Permite que nuevos usuarios (por ej. al entrar con Google) queden registrados
-- inmediatamente como alumnos activos en el tenant principal y completen
-- su instituto, carrera y curso sin esperar aprobación manual.
-- =============================================================================

set search_path = public, extensions;

-- 1. Campos académicos en alumnos
alter table public.alumnos
  add column if not exists instituto text,
  add column if not exists carrera   text,
  add column if not exists curso     text;

-- 2. Actualizar handle_new_user():
--    Si ya existe un tenant creado, el nuevo usuario nace activo como 'alumno'
--    y con su fila básica en public.alumnos vinculada por perfil_id.
--    (Si aún no hay tenant —por ej. antes del bootstrap— nace 'pendiente').
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant_id uuid;
  v_nombre    text;
begin
  select id into v_tenant_id
  from public.tenants
  order by creado_en asc
  limit 1;

  v_nombre := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  if v_tenant_id is not null then
    insert into public.perfiles (id, tenant_id, rol, nombre_completo, email, activo)
    values (new.id, v_tenant_id, 'alumno', v_nombre, coalesce(new.email, ''), true)
    on conflict (id) do nothing;

    insert into public.alumnos (tenant_id, perfil_id, nombre_completo, es_menor)
    values (v_tenant_id, new.id, coalesce(nullif(v_nombre, ''), 'Alumno'), false)
    on conflict (perfil_id) do nothing;
  else
    insert into public.perfiles (id, email, nombre_completo)
    values (new.id, coalesce(new.email, ''), v_nombre)
    on conflict (id) do nothing;
  end if;

  return new;
end $$;

-- 3. Actualizar mi_perfil() para incluir los datos académicos del alumno si aplica
create or replace function public.mi_perfil()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id',              p.id,
    'rol',             p.rol,
    'activo',          p.activo,
    'nombre_completo', p.nombre_completo,
    'email',           p.email,
    'tenant_id',       p.tenant_id,
    'tenant_nombre',   t.nombre,
    'instituto',       a.instituto,
    'carrera',         a.carrera,
    'curso',           a.curso
  )
  from public.perfiles p
  left join public.tenants t on t.id = p.tenant_id
  left join public.alumnos a on a.perfil_id = p.id
  where p.id = auth.uid()
$$;

-- 4. RPC para completar/actualizar instituto, carrera y curso del alumno actual
create or replace function public.completar_registro_alumno(
  p_instituto       text,
  p_carrera         text,
  p_curso           text,
  p_nombre_completo text default null
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid       uuid := auth.uid();
  v_perfil    public.perfiles;
  v_tenant_id uuid;
  v_nombre    text;
  v_alumno_id uuid;
  v_inst      text := trim(coalesce(p_instituto, ''));
  v_carr      text := trim(coalesce(p_carrera, ''));
  v_curso     text := trim(coalesce(p_curso, ''));
begin
  if v_uid is null then
    raise exception 'NO_AUTENTICADO' using errcode = '42501';
  end if;

  if length(v_inst) < 2 or length(v_carr) < 2 or length(v_curso) < 2 then
    raise exception 'DATOS_INCOMPLETOS: completá instituto, carrera y curso' using errcode = '22023';
  end if;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then
    raise exception 'PERFIL_NO_ENCONTRADO' using errcode = '42501';
  end if;

  v_tenant_id := v_perfil.tenant_id;
  if v_tenant_id is null then
    select id into v_tenant_id from public.tenants order by creado_en asc limit 1;
  end if;
  if v_tenant_id is null then
    raise exception 'SIN_TENANT_CONFIGURADO' using errcode = '22023';
  end if;

  v_nombre := coalesce(
    nullif(trim(p_nombre_completo), ''),
    nullif(trim(v_perfil.nombre_completo), ''),
    split_part(v_perfil.email, '@', 1)
  );

  -- Si estaba pendiente, queda activo inmediatamente como alumno (sin esperar aprobación)
  if v_perfil.rol = 'pendiente' or not v_perfil.activo then
    update public.perfiles
       set tenant_id = v_tenant_id,
           rol = case when v_perfil.rol = 'pendiente' then 'alumno'::public.rol_app else v_perfil.rol end,
           activo = true,
           nombre_completo = v_nombre
     where id = v_uid;
  elsif nullif(trim(p_nombre_completo), '') is not null then
    update public.perfiles set nombre_completo = v_nombre where id = v_uid;
  end if;

  insert into public.alumnos (
    tenant_id, perfil_id, nombre_completo, es_menor, instituto, carrera, curso
  ) values (
    v_tenant_id, v_uid, v_nombre, false, v_inst, v_carr, v_curso
  )
  on conflict (perfil_id) do update set
    nombre_completo = excluded.nombre_completo,
    instituto       = excluded.instituto,
    carrera         = excluded.carrera,
    curso           = excluded.curso
  returning id into v_alumno_id;

  return jsonb_build_object(
    'alumno_id', v_alumno_id,
    'instituto', v_inst,
    'carrera',   v_carr,
    'curso',     v_curso
  );
end $$;

revoke all on function public.completar_registro_alumno(text, text, text, text) from public, anon;
grant execute on function public.completar_registro_alumno(text, text, text, text) to authenticated;

-- 5. Backfill para usuarios que ya hubieran quedado en 'pendiente' en Cloud
do $$
declare
  v_tenant_id uuid;
begin
  select id into v_tenant_id from public.tenants order by creado_en asc limit 1;
  if v_tenant_id is not null then
    update public.perfiles
       set tenant_id = v_tenant_id, rol = 'alumno', activo = true
     where rol = 'pendiente';

    insert into public.alumnos (tenant_id, perfil_id, nombre_completo, es_menor)
    select p.tenant_id, p.id, coalesce(nullif(trim(p.nombre_completo), ''), 'Alumno'), false
      from public.perfiles p
     where p.rol = 'alumno'
       and not exists (select 1 from public.alumnos a where a.perfil_id = p.id);
  end if;
end $$;
