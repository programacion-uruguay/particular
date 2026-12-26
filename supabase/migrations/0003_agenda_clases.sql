-- =============================================================================
-- 0003_agenda_clases.sql
-- RPCs seguras para agendar clases (con buffer y detección clara de solapes),
-- validar domicilio, cargar planes/créditos en el ledger, registrar post-clase,
-- y consultar próximas clases desde el portal sin exponer nota_interna.
-- =============================================================================

set search_path = public, extensions;

-- -----------------------------------------------------------------------------
-- 1. RPC: agendar_clase (staff: admin o docente)
-- -----------------------------------------------------------------------------
create or replace function public.agendar_clase(
  p_alumno_id       uuid,
  p_inicio_at       timestamptz,
  p_duracion_min    int,
  p_modalidad       public.modalidad_clase,
  p_ubicacion_o_url text default null,
  p_docente_id      uuid default null,
  p_plan_id         uuid default null
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant_id uuid := private.tenant_actual();
  v_docente   uuid := coalesce(p_docente_id, auth.uid());
  v_fin_at    timestamptz;
  v_clase_id  uuid;
  v_saldo     numeric(8,2) := 0;
  v_plan_id   uuid := p_plan_id;
begin
  if not private.es_staff() or v_tenant_id is null then
    raise exception 'SIN_PERMISO: solo docentes o administradores pueden agendar clases' using errcode = '42501';
  end if;

  if p_duracion_min is null or p_duracion_min < 30 or p_duracion_min > 480 then
    raise exception 'DURACION_INVALIDA: la duración debe estar entre 30 y 480 minutos' using errcode = '22023';
  end if;

  -- Si es docente (no admin), puede agendar a sus alumnos o a alumnos del tenant aún sin docente asignado
  if not exists (
    select 1 from public.alumnos a
    where a.id = p_alumno_id
      and a.tenant_id = v_tenant_id
      and a.activo
      and (
        private.es_admin()
        or exists (select 1 from public.docentes_alumnos da where da.alumno_id = a.id and da.docente_id = auth.uid())
        or not exists (select 1 from public.docentes_alumnos da where da.alumno_id = a.id)
      )
  ) then
    raise exception 'ALUMNO_NO_DISPONIBLE: no tenés acceso a este alumno en tu academia' using errcode = '42501';
  end if;

  -- Si es docente no-admin, solo agenda para sí mismo
  if not private.es_admin() and v_docente <> auth.uid() then
    raise exception 'SIN_PERMISO: un docente solo puede agendar en su propia agenda' using errcode = '42501';
  end if;

  -- Si no se indicó plan, tomar el último plan activo del alumno (si tiene)
  if v_plan_id is null then
    select id into v_plan_id
    from public.planes_alumno
    where tenant_id = v_tenant_id and alumno_id = p_alumno_id and estado = 'activo'
    order by creado_en desc
    limit 1;
  end if;

  v_fin_at := p_inicio_at + make_interval(mins => p_duracion_min);

  begin
    insert into public.clases (
      tenant_id, docente_id, alumno_id, plan_id,
      inicio_at, fin_at, modalidad, ubicacion_o_url, creado_por
    ) values (
      v_tenant_id, v_docente, p_alumno_id, v_plan_id,
      p_inicio_at, v_fin_at, p_modalidad, nullif(trim(coalesce(p_ubicacion_o_url, '')), ''), auth.uid()
    )
    returning id into v_clase_id;
  exception
    when exclusion_violation then
      raise exception 'SOLAPE_HORARIO: el horario se superpone con otra clase o su margen de traslado (30 min)' using errcode = '23P01';
  end;

  select coalesce(sum(horas_delta), 0)::numeric(8,2)
    into v_saldo
    from public.ledger_horas
   where tenant_id = v_tenant_id and alumno_id = p_alumno_id;

  return jsonb_build_object(
    'clase_id',          v_clase_id,
    'inicio_at',         p_inicio_at,
    'fin_at',            v_fin_at,
    'modalidad',         p_modalidad,
    'saldo_horas',       v_saldo,
    'alerta_saldo_bajo', (v_saldo <= 0)
  );
end $$;

-- -----------------------------------------------------------------------------
-- 2. RPC: actualizar_domicilio_alumno (para habilitar modalidad domicilio)
-- -----------------------------------------------------------------------------
create or replace function public.actualizar_domicilio_alumno(
  p_alumno_id uuid,
  p_direccion text,
  p_validada  boolean default true
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant_id uuid := private.tenant_actual();
  v_dir       text := trim(coalesce(p_direccion, ''));
begin
  if not private.es_staff() or v_tenant_id is null then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;
  if not private.es_mi_alumno(p_alumno_id)
     and exists (select 1 from public.docentes_alumnos where alumno_id = p_alumno_id) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;
  if length(v_dir) < 4 then
    raise exception 'DIRECCION_INVALIDA: ingresá una dirección válida' using errcode = '22023';
  end if;

  update public.alumnos
     set direccion_domicilio = v_dir,
         direccion_validada  = p_validada
   where id = p_alumno_id and tenant_id = v_tenant_id;

  if not found then
    raise exception 'ALUMNO_NO_ENCONTRADO' using errcode = '22023';
  end if;

  return jsonb_build_object('alumno_id', p_alumno_id, 'direccion_validada', p_validada);
end $$;

-- -----------------------------------------------------------------------------
-- 3. RPC: cargar_plan_alumno (crédito inmutable en ledger_horas)
-- -----------------------------------------------------------------------------
create or replace function public.cargar_plan_alumno(
  p_alumno_id uuid,
  p_tipo      public.tipo_plan,
  p_horas     numeric,
  p_precio    numeric default 0,
  p_vence_en  date default null,
  p_motivo    text default null
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant_id uuid := private.tenant_actual();
  v_plan_id   uuid;
  v_mov       public.tipo_movimiento;
  v_saldo     numeric(8,2);
begin
  if not private.es_staff() or v_tenant_id is null then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;
  if p_horas is null or p_horas <= 0 or p_horas > 200 then
    raise exception 'HORAS_INVALIDAS: indicá una cantidad de horas positiva' using errcode = '22023';
  end if;
  if not exists (select 1 from public.alumnos where id = p_alumno_id and tenant_id = v_tenant_id) then
    raise exception 'ALUMNO_NO_ENCONTRADO' using errcode = '22023';
  end if;

  insert into public.planes_alumno (
    tenant_id, alumno_id, tipo, horas_incluidas, precio, moneda, vence_en, estado, creado_por
  ) values (
    v_tenant_id, p_alumno_id, p_tipo, p_horas, coalesce(p_precio, 0), 'UYU', p_vence_en, 'activo', auth.uid()
  )
  returning id into v_plan_id;

  v_mov := case p_tipo
    when 'abono_mensual' then 'CREDITO_ABONO'::public.tipo_movimiento
    else 'CREDITO_PACK'::public.tipo_movimiento
  end;

  insert into public.ledger_horas (
    tenant_id, alumno_id, plan_id, tipo_movimiento, horas_delta, motivo, creado_por
  ) values (
    v_tenant_id, p_alumno_id, v_plan_id, v_mov, p_horas,
    coalesce(nullif(trim(p_motivo), ''), format('Carga de plan %s (%s h)', p_tipo, p_horas)),
    auth.uid()
  );

  select coalesce(sum(horas_delta), 0)::numeric(8,2)
    into v_saldo
    from public.ledger_horas
   where tenant_id = v_tenant_id and alumno_id = p_alumno_id;

  return jsonb_build_object('plan_id', v_plan_id, 'saldo_horas', v_saldo);
end $$;

-- -----------------------------------------------------------------------------
-- 4. RPC: registrar_post_clase (realizada o ausente -> DEBITO_CLASE)
-- -----------------------------------------------------------------------------
create or replace function public.registrar_post_clase(
  p_clase_id            uuid,
  p_estado              public.estado_clase,
  p_tema_visto          text,
  p_tarea_asignada      text default null,
  p_observacion_visible text default null,
  p_nota_interna        text default null
)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clase public.clases;
begin
  select * into v_clase from public.clases where id = p_clase_id for update;

  if not found or not private.puede_gestionar_clase(v_clase.tenant_id, v_clase.docente_id) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;
  if p_estado not in ('realizada', 'ausente') then
    raise exception 'ESTADO_INVALIDO: el registro post-clase solo admite realizada o ausente' using errcode = '22023';
  end if;
  if v_clase.estado <> 'agendada' then
    raise exception 'CLASE_YA_CERRADA: la clase ya está en estado %', v_clase.estado using errcode = '22023';
  end if;

  update public.clases
     set estado              = p_estado,
         tema_visto          = nullif(trim(coalesce(p_tema_visto, '')), ''),
         tarea_asignada      = nullif(trim(coalesce(p_tarea_asignada, '')), ''),
         observacion_visible = nullif(trim(coalesce(p_observacion_visible, '')), ''),
         nota_interna        = nullif(trim(coalesce(p_nota_interna, '')), ''),
         actualizado_en      = now()
   where id = p_clase_id;

  insert into public.ledger_horas (
    tenant_id, alumno_id, plan_id, clase_id, tipo_movimiento, horas_delta, motivo, creado_por
  ) values (
    v_clase.tenant_id, v_clase.alumno_id, v_clase.plan_id, v_clase.id,
    'DEBITO_CLASE', -v_clase.duracion_horas,
    coalesce(nullif(trim(p_tema_visto), ''), format('Clase %s', p_estado)),
    auth.uid()
  );

  return jsonb_build_object(
    'clase_id',          v_clase.id,
    'estado',            p_estado,
    'horas_descontadas', v_clase.duracion_horas
  );
end $$;

-- -----------------------------------------------------------------------------
-- 5. RPC: portal_proximas_clases (alumno/tutor, SIN nota_interna)
-- -----------------------------------------------------------------------------
create or replace function public.portal_proximas_clases()
returns table (
  clase_id        uuid,
  alumno_id       uuid,
  alumno_nombre   text,
  docente_nombre  text,
  inicio_at       timestamptz,
  fin_at          timestamptz,
  duracion_horas  numeric,
  modalidad       public.modalidad_clase,
  ubicacion_o_url text,
  estado          public.estado_clase,
  minutos_corte   int
)
language sql stable security definer set search_path = '' as $$
  select
    c.id              as clase_id,
    c.alumno_id       as alumno_id,
    a.nombre_completo as alumno_nombre,
    d.nombre_completo as docente_nombre,
    c.inicio_at       as inicio_at,
    c.fin_at          as fin_at,
    c.duracion_horas  as duracion_horas,
    c.modalidad       as modalidad,
    case
      when c.modalidad = 'domicilio' then 'En tu domicilio registrado'
      else c.ubicacion_o_url
    end               as ubicacion_o_url,
    c.estado          as estado,
    t.minutos_cancelacion as minutos_corte
  from public.clases c
  join public.alumnos a  on a.id = c.alumno_id
  join public.perfiles d on d.id = c.docente_id
  join public.tenants t  on t.id = c.tenant_id
  where c.estado = 'agendada'
    and c.fin_at >= now() - interval '2 hours'
    and private.es_alumno_propio_o_tutelado(c.alumno_id)
  order by c.inicio_at asc
$$;

revoke all on function public.agendar_clase(uuid, timestamptz, int, public.modalidad_clase, text, uuid, uuid) from public, anon;
revoke all on function public.actualizar_domicilio_alumno(uuid, text, boolean) from public, anon;
revoke all on function public.cargar_plan_alumno(uuid, public.tipo_plan, numeric, numeric, date, text) from public, anon;
revoke all on function public.registrar_post_clase(uuid, public.estado_clase, text, text, text, text) from public, anon;
revoke all on function public.portal_proximas_clases() from public, anon;

grant execute on function public.agendar_clase(uuid, timestamptz, int, public.modalidad_clase, text, uuid, uuid) to authenticated;
grant execute on function public.actualizar_domicilio_alumno(uuid, text, boolean) to authenticated;
grant execute on function public.cargar_plan_alumno(uuid, public.tipo_plan, numeric, numeric, date, text) to authenticated;
grant execute on function public.registrar_post_clase(uuid, public.estado_clase, text, text, text, text) to authenticated;
grant execute on function public.portal_proximas_clases() to authenticated;
