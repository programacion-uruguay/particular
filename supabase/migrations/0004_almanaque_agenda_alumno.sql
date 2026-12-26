-- =============================================================================
-- 0004_almanaque_agenda_alumno.sql
-- Almanaque mensual de disponibilidad (público sin PII y portal multi-tenant),
-- autogestión de reservas para alumno/tutor, gestión de horarios semanales y
-- enlace recurrente/individual de videollamada para docentes.
-- =============================================================================

set search_path = public, extensions;

-- -----------------------------------------------------------------------------
-- 1. Enlace online recurrente opcional por tenant
-- -----------------------------------------------------------------------------
alter table public.tenants
  add column if not exists url_online_default text
  check (url_online_default is null or url_online_default ~ '^https://');

-- -----------------------------------------------------------------------------
-- 2. Actualizar private.clases_preparar() para soportar reservas online de
--    alumno/tutor cuando el docente aún no cargó url_online_default.
--    Conserva estrictamente la validación https:// y la exigencia de URL para
--    inserciones directas de staff/postgres sin url_online_default.
-- -----------------------------------------------------------------------------
create or replace function private.clases_preparar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant public.tenants;
  v_alumno public.alumnos;
  v_url    text;
begin
  select * into v_tenant from public.tenants where id = new.tenant_id;
  select * into v_alumno from public.alumnos where id = new.alumno_id;

  perform private.assert_rol(new.docente_id, array['docente', 'admin']::public.rol_app[], 'docente_id');

  case new.modalidad
    when 'online' then
      new.buffer_traslado_min := 0;
      v_url := nullif(trim(coalesce(new.ubicacion_o_url, '')), '');

      if v_url is null then
        if v_tenant.url_online_default is not null and v_tenant.url_online_default ~ '^https://' then
          new.ubicacion_o_url := v_tenant.url_online_default;
        elsif not private.es_staff() and auth.uid() is not null then
          new.ubicacion_o_url := null;
        else
          raise exception 'MODALIDAD_ONLINE_REQUIERE_URL: indicá el link https de Zoom/Meet' using errcode = '23514';
        end if;
      elsif v_url !~ '^https://' then
        raise exception 'MODALIDAD_ONLINE_REQUIERE_URL: indicá el link https de Zoom/Meet' using errcode = '23514';
      else
        new.ubicacion_o_url := v_url;
      end if;
    when 'sede' then
      new.buffer_traslado_min := 0;
      new.ubicacion_o_url := v_tenant.direccion_sede;
    when 'domicilio' then
      if not v_alumno.direccion_validada or coalesce(trim(v_alumno.direccion_domicilio), '') = '' then
        raise exception 'DOMICILIO_SIN_DIRECCION_VALIDADA: el alumno no tiene dirección validada' using errcode = '23514';
      end if;
      new.ubicacion_o_url := v_alumno.direccion_domicilio;
      if tg_op = 'INSERT' and coalesce(new.buffer_traslado_min, 0) = 0 then
        new.buffer_traslado_min := v_tenant.buffer_traslado_min_default;
      end if;
  end case;

  new.bloque_inicio_at := new.inicio_at - make_interval(mins => new.buffer_traslado_min);
  new.bloque_fin_at    := new.fin_at    + make_interval(mins => new.buffer_traslado_min);
  new.actualizado_en   := now();
  return new;
end $$;

-- -----------------------------------------------------------------------------
-- 3. Helper interno privado: disponibilidad sanitizada (CERO PII) de un tenant
-- -----------------------------------------------------------------------------
create or replace function private.obtener_disponibilidad_tenant(
  p_tenant_id uuid,
  p_desde     date,
  p_hasta     date
)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tenant   public.tenants;
  v_desde    date;
  v_hasta    date;
  v_desde_ts timestamptz;
  v_hasta_ts timestamptz;
begin
  select * into v_tenant from public.tenants where id = p_tenant_id;
  if not found then
    return jsonb_build_object(
      'tenant_id', null,
      'docentes', '[]'::jsonb,
      'disponibilidad', '[]'::jsonb,
      'ocupados', '[]'::jsonb,
      'feriados', '[]'::jsonb
    );
  end if;

  v_desde := coalesce(p_desde, (now() at time zone v_tenant.zona_horaria)::date);
  v_hasta := coalesce(p_hasta, v_desde + 45);
  if v_hasta < v_desde then
    v_hasta := v_desde + 30;
  end if;
  v_hasta := least(v_hasta, v_desde + 100);

  v_desde_ts := (v_desde::timestamp at time zone v_tenant.zona_horaria);
  v_hasta_ts := ((v_hasta + 1)::timestamp at time zone v_tenant.zona_horaria);

  return jsonb_build_object(
    'tenant_id', v_tenant.id,
    'tenant_nombre', v_tenant.nombre,
    'zona_horaria', v_tenant.zona_horaria,
    'direccion_sede', v_tenant.direccion_sede,
    'buffer_traslado_min', v_tenant.buffer_traslado_min_default,
    'minutos_cancelacion', v_tenant.minutos_cancelacion,
    'desde', v_desde,
    'hasta', v_hasta,
    'docentes', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'nombre', coalesce(nullif(trim(p.nombre_completo), ''), 'Docente')
        )
        order by p.rol = 'docente' desc, coalesce(nullif(trim(p.nombre_completo), ''), 'Docente') asc
      )
      from public.perfiles p
      where p.tenant_id = v_tenant.id
        and p.activo
        and p.rol in ('docente', 'admin')
        and exists (
          select 1 from public.disponibilidad_docente dd
          where dd.tenant_id = v_tenant.id and dd.docente_id = p.id
        )
    ), '[]'::jsonb),
    'disponibilidad', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', dd.id,
          'docente_id', dd.docente_id,
          'dia_semana', dd.dia_semana,
          'hora_inicio', to_char(dd.hora_inicio, 'HH24:MI'),
          'hora_fin', to_char(dd.hora_fin, 'HH24:MI'),
          'modalidades', to_jsonb(dd.modalidades)
        )
        order by dd.dia_semana asc, dd.hora_inicio asc
      )
      from public.disponibilidad_docente dd
      join public.perfiles p on p.id = dd.docente_id
      where dd.tenant_id = v_tenant.id
        and p.tenant_id = v_tenant.id
        and p.activo
        and p.rol in ('docente', 'admin')
    ), '[]'::jsonb),
    'ocupados', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'docente_id', c.docente_id,
          'inicio_at', c.bloque_inicio_at,
          'fin_at', c.bloque_fin_at
        )
        order by c.bloque_inicio_at asc
      )
      from public.clases c
      where c.tenant_id = v_tenant.id
        and c.estado in ('agendada', 'realizada')
        and tstzrange(c.bloque_inicio_at, c.bloque_fin_at, '[)')
            && tstzrange(v_desde_ts, v_hasta_ts, '[)')
    ), '[]'::jsonb),
    'feriados', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'fecha', f.fecha,
          'nombre', f.nombre
        )
        order by f.fecha asc
      )
      from public.feriados f
      where f.tenant_id = v_tenant.id
        and f.fecha between v_desde and v_hasta
    ), '[]'::jsonb)
  );
end $$;

revoke all on function private.obtener_disponibilidad_tenant(uuid, date, date) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. RPC pública: agenda_disponibilidad_publica (solo bloques libres/ocupados)
-- -----------------------------------------------------------------------------
create or replace function public.agenda_disponibilidad_publica(
  p_desde       date default null,
  p_hasta       date default null,
  p_tenant_slug text default 'principal'
)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tenant_id uuid;
begin
  select id into v_tenant_id
  from public.tenants
  where slug = coalesce(nullif(trim(p_tenant_slug), ''), 'principal')
  limit 1;

  if v_tenant_id is null then
    select id into v_tenant_id
    from public.tenants
    order by creado_en asc
    limit 1;
  end if;

  if v_tenant_id is null then
    return jsonb_build_object(
      'tenant_id', null,
      'docentes', '[]'::jsonb,
      'disponibilidad', '[]'::jsonb,
      'ocupados', '[]'::jsonb,
      'feriados', '[]'::jsonb
    );
  end if;

  return private.obtener_disponibilidad_tenant(v_tenant_id, p_desde, p_hasta);
end $$;

-- -----------------------------------------------------------------------------
-- 5. RPC autenticada: portal_disponibilidad (aislada por tenant actual)
-- -----------------------------------------------------------------------------
create or replace function public.portal_disponibilidad(
  p_desde date default null,
  p_hasta date default null
)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tenant_id uuid := private.tenant_actual();
begin
  if v_tenant_id is null then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  return private.obtener_disponibilidad_tenant(v_tenant_id, p_desde, p_hasta);
end $$;

-- -----------------------------------------------------------------------------
-- 6. RPC autenticada: portal_contexto_agendamiento (sin dirección literal)
-- -----------------------------------------------------------------------------
create or replace function public.portal_contexto_agendamiento()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tenant_id uuid := private.tenant_actual();
  v_rol       public.rol_app := private.rol_actual();
  v_tenant    public.tenants;
begin
  if v_tenant_id is null or v_rol not in ('alumno', 'tutor') then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  select * into v_tenant from public.tenants where id = v_tenant_id;

  return jsonb_build_object(
    'tenant_nombre', v_tenant.nombre,
    'direccion_sede', v_tenant.direccion_sede,
    'buffer_traslado_min', v_tenant.buffer_traslado_min_default,
    'minutos_cancelacion', v_tenant.minutos_cancelacion,
    'tiene_url_online_default', (v_tenant.url_online_default is not null),
    'alumnos', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'alumno_id', a.id,
          'nombre_completo', a.nombre_completo,
          'direccion_validada', a.direccion_validada,
          'saldo_horas', coalesce((
            select sum(l.horas_delta)::numeric(8,2)
            from public.ledger_horas l
            where l.tenant_id = v_tenant_id and l.alumno_id = a.id
          ), 0::numeric(8,2)),
          'docente_preferido_id', coalesce((
            select da.docente_id
            from public.docentes_alumnos da
            join public.perfiles p on p.id = da.docente_id
            where da.tenant_id = v_tenant_id
              and da.alumno_id = a.id
              and p.activo
              and exists (
                select 1 from public.disponibilidad_docente dd
                where dd.tenant_id = v_tenant_id and dd.docente_id = da.docente_id
              )
            order by da.creado_en desc
            limit 1
          ), (
            select da.docente_id
            from public.docentes_alumnos da
            join public.perfiles p on p.id = da.docente_id
            where da.tenant_id = v_tenant_id
              and da.alumno_id = a.id
              and p.activo
            order by da.creado_en desc
            limit 1
          ))
        )
        order by a.nombre_completo asc
      )
      from public.alumnos a
      where a.tenant_id = v_tenant_id
        and a.activo
        and private.es_alumno_propio_o_tutelado(a.id)
    ), '[]'::jsonb),
    'docentes', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'nombre', coalesce(nullif(trim(p.nombre_completo), ''), 'Docente')
        )
        order by p.rol = 'docente' desc, coalesce(nullif(trim(p.nombre_completo), ''), 'Docente') asc
      )
      from public.perfiles p
      where p.tenant_id = v_tenant_id
        and p.activo
        and p.rol in ('docente', 'admin')
        and (
          exists (
            select 1 from public.disponibilidad_docente dd
            where dd.tenant_id = v_tenant_id and dd.docente_id = p.id
          )
          or not exists (
            select 1 from public.disponibilidad_docente dd2
            where dd2.tenant_id = v_tenant_id
          )
        )
    ), '[]'::jsonb),
    'mis_ocupados', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'alumno_id', c.alumno_id,
          'inicio_at', c.inicio_at,
          'fin_at', c.fin_at
        )
        order by c.inicio_at asc
      )
      from public.clases c
      where c.tenant_id = v_tenant_id
        and c.estado = 'agendada'
        and c.fin_at >= now() - interval '2 hours'
        and private.es_alumno_propio_o_tutelado(c.alumno_id)
    ), '[]'::jsonb)
  );
end $$;

-- -----------------------------------------------------------------------------
-- 7. RPC autenticada: portal_agendar_clase (alumno o tutor)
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

  if p_duracion_min is null or p_duracion_min not in (60, 90, 120) then
    raise exception 'DURACION_INVALIDA: elegí una duración de 60, 90 o 120 minutos' using errcode = '22023';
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
      join public.disponibilidad_docente dd
        on dd.tenant_id = v_tenant_id and dd.docente_id = p.id
      where p.id = v_docente_id
        and p.tenant_id = v_tenant_id
        and p.activo
        and p.rol in ('docente', 'admin')
        and dd.dia_semana = v_dow
        and dd.hora_inicio <= v_inicio_local::time
        and dd.hora_fin >= v_fin_local::time
        and p_modalidad = any (dd.modalidades)
    ) then
      raise exception 'FUERA_DE_DISPONIBILIDAD: el horario elegido no está disponible para esa modalidad' using errcode = '22023';
    end if;
  else
    select exists (
      select 1
      from public.perfiles p
      join public.disponibilidad_docente dd
        on dd.tenant_id = v_tenant_id and dd.docente_id = p.id
      where p.tenant_id = v_tenant_id
        and p.activo
        and p.rol in ('docente', 'admin')
        and dd.dia_semana = v_dow
        and dd.hora_inicio <= v_inicio_local::time
        and dd.hora_fin >= v_fin_local::time
        and p_modalidad = any (dd.modalidades)
    ) into v_hay_disp;

    if not v_hay_disp then
      raise exception 'FUERA_DE_DISPONIBILIDAD: no hay docentes disponibles en ese horario y modalidad' using errcode = '22023';
    end if;

    select p.id into v_docente_id
    from public.perfiles p
    join public.disponibilidad_docente dd
      on dd.tenant_id = v_tenant_id and dd.docente_id = p.id
    where p.tenant_id = v_tenant_id
      and p.activo
      and p.rol in ('docente', 'admin')
      and dd.dia_semana = v_dow
      and dd.hora_inicio <= v_inicio_local::time
      and dd.hora_fin >= v_fin_local::time
      and p_modalidad = any (dd.modalidades)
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

-- -----------------------------------------------------------------------------
-- 8. RPC staff: guardar_disponibilidad_docente
-- -----------------------------------------------------------------------------
create or replace function public.guardar_disponibilidad_docente(
  p_bloques            jsonb,
  p_docente_id         uuid default null,
  p_url_online_default text default null
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant_id uuid := private.tenant_actual();
  v_docente   uuid := coalesce(p_docente_id, auth.uid());
  v_elem      jsonb;
  v_dia       int;
  v_ini       time;
  v_fin       time;
  v_mods      public.modalidad_clase[];
  v_url       text;
  v_total     int := 0;
begin
  if not private.es_staff() or v_tenant_id is null then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  if not private.es_admin() and v_docente <> auth.uid() then
    raise exception 'SIN_PERMISO: solo podés editar tu propia disponibilidad' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.perfiles p
    where p.id = v_docente
      and p.tenant_id = v_tenant_id
      and p.activo
      and p.rol in ('docente', 'admin')
  ) then
    raise exception 'DOCENTE_NO_ENCONTRADO' using errcode = '22023';
  end if;

  if p_bloques is null or jsonb_typeof(p_bloques) <> 'array' then
    raise exception 'BLOQUES_INVALIDOS: enviá una lista de franjas horarias' using errcode = '22023';
  end if;

  -- Validar enlace online por defecto (solo admin)
  if private.es_admin() and p_url_online_default is not null then
    v_url := trim(p_url_online_default);
    if v_url <> '' and v_url !~ '^https://' then
      raise exception 'URL_INVALIDA: el enlace por defecto debe comenzar con https://' using errcode = '22023';
    end if;
    update public.tenants
       set url_online_default = nullif(v_url, '')
     where id = v_tenant_id;
  end if;

  delete from public.disponibilidad_docente
   where tenant_id = v_tenant_id and docente_id = v_docente;

  for v_elem in select * from jsonb_array_elements(p_bloques)
  loop
    v_dia := (v_elem ->> 'dia_semana')::int;
    v_ini := (v_elem ->> 'hora_inicio')::time;
    v_fin := (v_elem ->> 'hora_fin')::time;

    if v_dia is null or v_dia < 1 or v_dia > 7 then
      raise exception 'DIA_INVALIDO: dia_semana debe estar entre 1 (lunes) y 7 (domingo)' using errcode = '22023';
    end if;

    if v_ini is null or v_fin is null or v_fin <= v_ini then
      raise exception 'HORARIO_INVALIDO: la hora de fin debe ser posterior a la de inicio' using errcode = '22023';
    end if;

    if jsonb_typeof(v_elem -> 'modalidades') <> 'array' then
      raise exception 'MODALIDADES_INVALIDAS: indicá al menos una modalidad' using errcode = '22023';
    end if;

    select coalesce(array_agg(distinct (val)::public.modalidad_clase), array[]::public.modalidad_clase[])
      into v_mods
      from jsonb_array_elements_text(v_elem -> 'modalidades') as val
     where val in ('online', 'sede', 'domicilio');

    if coalesce(array_length(v_mods, 1), 0) = 0 then
      raise exception 'MODALIDADES_INVALIDAS: indicá al menos una modalidad válida' using errcode = '22023';
    end if;

    insert into public.disponibilidad_docente (
      tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
    ) values (
      v_tenant_id, v_docente, v_dia::smallint, v_ini, v_fin, v_mods
    );

    v_total := v_total + 1;
  end loop;

  return jsonb_build_object(
    'docente_id', v_docente,
    'total_bloques', v_total
  );
end $$;

-- -----------------------------------------------------------------------------
-- 9. RPC staff: actualizar_enlace_clase (clases online agendadas)
-- -----------------------------------------------------------------------------
create or replace function public.actualizar_enlace_clase(
  p_clase_id uuid,
  p_url      text
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clase public.clases;
  v_url   text := trim(coalesce(p_url, ''));
begin
  select * into v_clase from public.clases where id = p_clase_id for update;

  if not found or not private.puede_gestionar_clase(v_clase.tenant_id, v_clase.docente_id) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  if v_clase.estado <> 'agendada' then
    raise exception 'CLASE_NO_EDITABLE: solo podés cambiar el enlace de clases agendadas' using errcode = '22023';
  end if;

  if v_clase.modalidad <> 'online' then
    raise exception 'MODALIDAD_NO_ONLINE: solo las clases online usan enlace de videollamada' using errcode = '22023';
  end if;

  if v_url !~ '^https://' then
    raise exception 'MODALIDAD_ONLINE_REQUIERE_URL: indicá un enlace válido que empiece con https://' using errcode = '22023';
  end if;

  update public.clases
     set ubicacion_o_url = v_url,
         actualizado_en  = now()
   where id = p_clase_id;

  return jsonb_build_object(
    'clase_id', p_clase_id,
    'ubicacion_o_url', v_url
  );
end $$;

-- -----------------------------------------------------------------------------
-- Permisos explícitos de RPCs
-- -----------------------------------------------------------------------------
revoke all on function public.agenda_disponibilidad_publica(date, date, text) from public;
grant execute on function public.agenda_disponibilidad_publica(date, date, text) to anon, authenticated;

revoke all on function public.portal_disponibilidad(date, date) from public, anon;
grant execute on function public.portal_disponibilidad(date, date) to authenticated;

revoke all on function public.portal_contexto_agendamiento() from public, anon;
grant execute on function public.portal_contexto_agendamiento() to authenticated;

revoke all on function public.portal_agendar_clase(timestamptz, int, public.modalidad_clase, uuid, uuid) from public, anon;
grant execute on function public.portal_agendar_clase(timestamptz, int, public.modalidad_clase, uuid, uuid) to authenticated;

revoke all on function public.guardar_disponibilidad_docente(jsonb, uuid, text) from public, anon;
grant execute on function public.guardar_disponibilidad_docente(jsonb, uuid, text) to authenticated;

revoke all on function public.actualizar_enlace_clase(uuid, text) from public, anon;
grant execute on function public.actualizar_enlace_clase(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 10. Backfill idempotente de disponibilidad inicial en tenants sin horarios
--     (En supabase db reset, las migraciones corren antes de seed.sql, por lo
--      que el seed del Tenant 1 queda intacto; en Cloud carga L-V y Sáb).
-- -----------------------------------------------------------------------------
do $$
declare
  v_tenant  record;
  v_docente uuid;
begin
  for v_tenant in select id from public.tenants loop
    if not exists (
      select 1 from public.disponibilidad_docente dd where dd.tenant_id = v_tenant.id
    ) then
      select p.id into v_docente
      from public.perfiles p
      where p.tenant_id = v_tenant.id
        and p.activo
        and p.rol in ('docente', 'admin')
      order by (p.rol = 'docente') desc, p.creado_en asc
      limit 1;

      if v_docente is not null then
        insert into public.disponibilidad_docente (
          tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
        )
        select v_tenant.id, v_docente, d, '15:00'::time, '21:00'::time,
               array['online', 'sede', 'domicilio']::public.modalidad_clase[]
        from generate_series(1, 5) as d;

        insert into public.disponibilidad_docente (
          tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
        ) values (
          v_tenant.id, v_docente, 6, '09:00'::time, '13:00'::time,
          array['online', 'sede', 'domicilio']::public.modalidad_clase[]
        );
      end if;
    end if;
  end loop;
end $$;
