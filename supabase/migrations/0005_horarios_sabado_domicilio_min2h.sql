-- =============================================================================
-- 0005_horarios_sabado_domicilio_min2h.sql
-- Permite reservas por bloques contiguos de 30 minutos (1 h a 4 h),
-- exige un mínimo obligatorio de 2 horas (120 min) en modalidad domicilio,
-- soporta franjas contiguas separadas por modalidad y actualiza el sábado por
-- defecto a: 07:00–23:00 (online/domicilio) y 08:00–12:00 (sede / en casa).
-- =============================================================================

set search_path = public, extensions;

-- -----------------------------------------------------------------------------
-- 1. Actualizar public.portal_agendar_clase(...) con bloques de 30 min,
--    mínimo 2 h para domicilio y cobertura contigua multi-franja.
-- -----------------------------------------------------------------------------
create or replace function public.portal_agendar_clase(
  p_inicio_at    timestamptz,
  p_duracion_min int,
  p_modalidad    public.modalidad_clase,
  p_docente_id   uuid default null,
  p_alumno_id    uuid default null
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant_id    uuid := private.tenant_actual();
  v_rol          public.rol_app := private.rol_actual();
  v_tenant       public.tenants;
  v_alumno_id    uuid := p_alumno_id;
  v_docente_id   uuid := p_docente_id;
  v_fin_at       timestamptz;
  v_inicio_local timestamp;
  v_fin_local    timestamp;
  v_dow          smallint;
  v_buffer       int;
  v_bloque_ini   timestamptz;
  v_bloque_fin   timestamptz;
  v_plan_id      uuid;
  v_clase_id     uuid;
  v_clase        public.clases;
  v_saldo        numeric(8,2) := 0;
  v_hay_disp     boolean := false;
begin
  if v_tenant_id is null or v_rol not in ('alumno', 'tutor') then
    raise exception 'SIN_PERMISO: solo alumnos o tutores activos pueden reservar desde el portal' using errcode = '42501';
  end if;

  select * into v_tenant from public.tenants where id = v_tenant_id;

  if v_alumno_id is null and v_rol = 'alumno' then
    select a.id into v_alumno_id
    from public.alumnos a
    where a.tenant_id = v_tenant_id
      and a.perfil_id = auth.uid()
      and a.activo
    limit 1;
  end if;

  if v_alumno_id is null
     or not private.es_alumno_propio_o_tutelado(v_alumno_id)
     or not exists (
       select 1 from public.alumnos a
       where a.id = v_alumno_id and a.tenant_id = v_tenant_id and a.activo
     ) then
    raise exception 'SIN_PERMISO: no tenés permiso para agendar clases para ese alumno' using errcode = '42501';
  end if;

  if p_duracion_min is null or p_duracion_min < 60 or p_duracion_min > 240 or (p_duracion_min % 30) <> 0 then
    raise exception 'DURACION_INVALIDA: elegí entre 1 h y 4 h en bloques de 30 minutos' using errcode = '22023';
  end if;

  if p_modalidad = 'domicilio' and p_duracion_min < 120 then
    raise exception 'DOMICILIO_MINIMO_2H: las clases a domicilio requieren un mínimo obligatorio de 2 horas (120 min)' using errcode = '22023';
  end if;

  if p_inicio_at is null or p_inicio_at < now() + interval '30 minutes' then
    raise exception 'HORARIO_PASADO: reservá con al menos 30 minutos de anticipación' using errcode = '22023';
  end if;

  if p_inicio_at > now() + interval '90 days' then
    raise exception 'HORARIO_FUERA_DE_RANGO: solo podés reservar hasta 90 días hacia adelante' using errcode = '22023';
  end if;

  v_fin_at := p_inicio_at + make_interval(mins => p_duracion_min);
  v_inicio_local := p_inicio_at at time zone v_tenant.zona_horaria;
  v_fin_local := v_fin_at at time zone v_tenant.zona_horaria;

  if v_inicio_local::date <> v_fin_local::date then
    raise exception 'FUERA_DE_DISPONIBILIDAD: la clase debe iniciar y terminar el mismo día' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.feriados f
    where f.tenant_id = v_tenant_id
      and f.fecha = v_inicio_local::date
  ) then
    raise exception 'DIA_FERIADO: no se dictan clases en días feriados' using errcode = '22023';
  end if;

  v_dow := extract(isodow from v_inicio_local)::smallint;
  v_buffer := case when p_modalidad = 'domicilio' then v_tenant.buffer_traslado_min_default else 0 end;
  v_bloque_ini := p_inicio_at - make_interval(mins => v_buffer);
  v_bloque_fin := v_fin_at + make_interval(mins => v_buffer);

  if v_docente_id is not null then
    if not exists (
      select 1
      from public.perfiles p
      where p.id = v_docente_id
        and p.tenant_id = v_tenant_id
        and p.activo
        and p.rol in ('docente', 'admin')
        and not exists (
          select 1
          from generate_series(0, p_duracion_min - 30, 30) as off_min
          where not exists (
            select 1
            from public.disponibilidad_docente dd
            where dd.tenant_id = v_tenant_id
              and dd.docente_id = p.id
              and dd.dia_semana = v_dow
              and p_modalidad = any (dd.modalidades)
              and dd.hora_inicio <= (v_inicio_local + make_interval(mins => off_min))::time
              and dd.hora_fin >= (v_inicio_local + make_interval(mins => off_min + 30))::time
          )
        )
    ) then
      raise exception 'FUERA_DE_DISPONIBILIDAD: el horario elegido no está disponible para esa modalidad' using errcode = '22023';
    end if;
  else
    select exists (
      select 1
      from public.perfiles p
      where p.tenant_id = v_tenant_id
        and p.activo
        and p.rol in ('docente', 'admin')
        and not exists (
          select 1
          from generate_series(0, p_duracion_min - 30, 30) as off_min
          where not exists (
            select 1
            from public.disponibilidad_docente dd
            where dd.tenant_id = v_tenant_id
              and dd.docente_id = p.id
              and dd.dia_semana = v_dow
              and p_modalidad = any (dd.modalidades)
              and dd.hora_inicio <= (v_inicio_local + make_interval(mins => off_min))::time
              and dd.hora_fin >= (v_inicio_local + make_interval(mins => off_min + 30))::time
          )
        )
    ) into v_hay_disp;

    if not v_hay_disp then
      raise exception 'FUERA_DE_DISPONIBILIDAD: no hay docentes disponibles en ese horario y modalidad' using errcode = '22023';
    end if;

    select p.id into v_docente_id
    from public.perfiles p
    where p.tenant_id = v_tenant_id
      and p.activo
      and p.rol in ('docente', 'admin')
      and not exists (
        select 1
        from generate_series(0, p_duracion_min - 30, 30) as off_min
        where not exists (
          select 1
          from public.disponibilidad_docente dd
          where dd.tenant_id = v_tenant_id
            and dd.docente_id = p.id
            and dd.dia_semana = v_dow
            and p_modalidad = any (dd.modalidades)
            and dd.hora_inicio <= (v_inicio_local + make_interval(mins => off_min))::time
            and dd.hora_fin >= (v_inicio_local + make_interval(mins => off_min + 30))::time
        )
      )
      and not exists (
        select 1 from public.clases c
        where c.docente_id = p.id
          and c.estado in ('agendada', 'realizada')
          and tstzrange(c.bloque_inicio_at, c.bloque_fin_at, '[)')
              && tstzrange(v_bloque_ini, v_bloque_fin, '[)')
      )
    order by
      exists (
        select 1 from public.docentes_alumnos da
        where da.tenant_id = v_tenant_id and da.alumno_id = v_alumno_id and da.docente_id = p.id
      ) desc,
      (p.rol = 'docente') desc,
      p.creado_en asc
    limit 1;

    if v_docente_id is null then
      raise exception 'SOLAPE_HORARIO: ese horario acaba de ser reservado o choca con el margen de traslado (30 min)' using errcode = '23P01';
    end if;
  end if;

  select id into v_plan_id
  from public.planes_alumno
  where tenant_id = v_tenant_id and alumno_id = v_alumno_id and estado = 'activo'
  order by creado_en desc
  limit 1;

  begin
    insert into public.clases (
      tenant_id, docente_id, alumno_id, plan_id,
      inicio_at, fin_at, modalidad, ubicacion_o_url, creado_por
    ) values (
      v_tenant_id, v_docente_id, v_alumno_id, v_plan_id,
      p_inicio_at, v_fin_at, p_modalidad,
      case when p_modalidad = 'online' then v_tenant.url_online_default else null end,
      auth.uid()
    )
    returning * into v_clase;
  exception
    when exclusion_violation then
      raise exception 'SOLAPE_HORARIO: ese horario acaba de ser reservado o choca con el margen de traslado (30 min)' using errcode = '23P01';
  end;

  v_clase_id := v_clase.id;

  select coalesce(sum(horas_delta), 0)::numeric(8,2)
    into v_saldo
    from public.ledger_horas
   where tenant_id = v_tenant_id and alumno_id = v_alumno_id;

  return jsonb_build_object(
    'clase_id', v_clase_id,
    'docente_id', v_clase.docente_id,
    'alumno_id', v_clase.alumno_id,
    'inicio_at', v_clase.inicio_at,
    'fin_at', v_clase.fin_at,
    'bloque_inicio_at', v_clase.bloque_inicio_at,
    'bloque_fin_at', v_clase.bloque_fin_at,
    'modalidad', v_clase.modalidad,
    'ubicacion_o_url', case
      when v_clase.modalidad = 'domicilio' then 'En tu domicilio registrado'
      else v_clase.ubicacion_o_url
    end,
    'saldo_horas', v_saldo,
    'alerta_saldo_bajo', (v_saldo <= 0)
  );
end $$;

revoke all on function public.portal_agendar_clase(timestamptz, int, public.modalidad_clase, uuid, uuid) from public, anon;
grant execute on function public.portal_agendar_clase(timestamptz, int, public.modalidad_clase, uuid, uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 2. Actualizar sábado por defecto (09:00–13:00 -> 07:00–23:00 Zoom/Domicilio
--    y 08:00–12:00 En casa / Sede) de forma idempotente.
-- -----------------------------------------------------------------------------
do $$
declare
  v_rec record;
begin
  for v_rec in
    select tenant_id, docente_id
    from public.disponibilidad_docente
    where dia_semana = 6
    group by tenant_id, docente_id
    having count(*) = 1
       and min(hora_inicio) = '09:00'::time
       and max(hora_fin) = '13:00'::time
  loop
    delete from public.disponibilidad_docente
     where tenant_id = v_rec.tenant_id
       and docente_id = v_rec.docente_id
       and dia_semana = 6;

    insert into public.disponibilidad_docente (
      tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
    ) values
      (
        v_rec.tenant_id, v_rec.docente_id, 6, '07:00'::time, '23:00'::time,
        array['online', 'domicilio']::public.modalidad_clase[]
      ),
      (
        v_rec.tenant_id, v_rec.docente_id, 6, '08:00'::time, '12:00'::time,
        array['sede']::public.modalidad_clase[]
      );
  end loop;
end $$;
