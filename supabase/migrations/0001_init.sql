-- =============================================================================
-- 0001_init.sql · Portal de Tutorías Híbridas (v1)
-- Esquema multi-tenant, helpers de autorización, RLS en todas las tablas,
-- ledger de horas inmutable, vista de saldos y RPC críticas:
--   · cancelar_clase               (regla de corte en servidor)
--   · revertir_cancelacion_tardia  (RB-09, reverso en 1 clic con motivo)
-- Zona horaria de negocio: America/Montevideo · Moneda base: UYU
-- =============================================================================

create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Tipos
-- -----------------------------------------------------------------------------
create type public.rol_app as enum ('admin', 'docente', 'alumno', 'tutor', 'pendiente');
create type public.modalidad_clase as enum ('online', 'sede', 'domicilio');
create type public.estado_clase as enum (
  'agendada', 'realizada', 'ausente',
  'cancelada_en_termino', 'cancelada_fuera_termino', 'cancelada_docente', 'cancelada_feriado'
);
create type public.tipo_plan as enum ('suelta', 'pack', 'abono_mensual');
create type public.estado_plan as enum ('activo', 'pausado', 'vencido', 'finalizado');
create type public.tipo_movimiento as enum (
  'CREDITO_PACK', 'CREDITO_ABONO', 'DEBITO_CLASE', 'DEBITO_CANCELACION_TARDIA',
  'ARRASTRE_FERIADO', 'EXTENSION_AUTO_PACK', 'REVERSO_DOCENTE', 'AJUSTE_MANUAL',
  'VENCIMIENTO_SEMESTRE'
);
create type public.tipo_recurso as enum ('mini_app', 'enlace', 'documento');
create type public.estado_recurso as enum ('pendiente', 'en_curso', 'completado');

-- -----------------------------------------------------------------------------
-- Tablas
-- -----------------------------------------------------------------------------
create table public.tenants (
  id                          uuid primary key default gen_random_uuid(),
  nombre                      text not null,
  slug                        text not null unique,
  zona_horaria                text not null default 'America/Montevideo',
  moneda_base                 char(3) not null default 'UYU',
  minutos_cancelacion         int  not null default 60 check (minutos_cancelacion between 0 and 2880),
  buffer_traslado_min_default int  not null default 30 check (buffer_traslado_min_default between 0 and 240),
  direccion_sede              text not null default 'La Blanqueada, Montevideo',
  max_reprogramaciones        int  not null default 2 check (max_reprogramaciones between 0 and 10),
  creado_en                   timestamptz not null default now()
);

create table public.perfiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  tenant_id       uuid references public.tenants (id) on delete restrict,
  rol             public.rol_app not null default 'pendiente',
  nombre_completo text not null default '',
  email           text not null,
  telefono        text,
  activo          boolean not null default false,
  creado_en       timestamptz not null default now(),
  unique (tenant_id, id),
  constraint perfiles_tenant_requerido check (rol = 'pendiente' or tenant_id is not null)
);
create index perfiles_tenant_rol_idx on public.perfiles (tenant_id, rol);

create table public.alumnos (
  id                       uuid primary key default gen_random_uuid(),
  tenant_id                uuid not null references public.tenants (id) on delete restrict,
  perfil_id                uuid unique,
  nombre_completo          text not null check (length(trim(nombre_completo)) > 0),
  fecha_nacimiento         date,
  es_menor                 boolean not null default true,
  direccion_domicilio      text,
  direccion_validada       boolean not null default false,
  notas_generales_internas text,
  activo                   boolean not null default true,
  creado_en                timestamptz not null default now(),
  unique (tenant_id, id),
  foreign key (tenant_id, perfil_id) references public.perfiles (tenant_id, id) on delete set null (perfil_id)
);

create table public.vinculos_tutor_alumno (
  tenant_id  uuid not null,
  tutor_id   uuid not null,
  alumno_id  uuid not null,
  parentesco text not null default 'tutor',
  creado_en  timestamptz not null default now(),
  primary key (tutor_id, alumno_id),
  foreign key (tenant_id, tutor_id)  references public.perfiles (tenant_id, id) on delete cascade,
  foreign key (tenant_id, alumno_id) references public.alumnos (tenant_id, id) on delete cascade
);
create index vinculos_alumno_idx on public.vinculos_tutor_alumno (alumno_id);

create table public.docentes_alumnos (
  tenant_id  uuid not null,
  docente_id uuid not null,
  alumno_id  uuid not null,
  creado_en  timestamptz not null default now(),
  primary key (docente_id, alumno_id),
  foreign key (tenant_id, docente_id) references public.perfiles (tenant_id, id) on delete cascade,
  foreign key (tenant_id, alumno_id)  references public.alumnos (tenant_id, id) on delete cascade deferrable initially deferred
);
create index docentes_alumnos_alumno_idx on public.docentes_alumnos (alumno_id);

create table public.periodos_lectivos (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  nombre    text not null,
  inicio    date not null,
  fin       date not null,
  unique (tenant_id, id),
  check (fin > inicio),
  exclude using gist (tenant_id with =, daterange(inicio, fin, '[]') with &&)
);

create table public.feriados (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  fecha     date not null,
  nombre    text not null,
  primary key (tenant_id, fecha)
);

create table public.planes_alumno (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null,
  alumno_id       uuid not null,
  periodo_id      uuid,
  tipo            public.tipo_plan not null,
  horas_incluidas numeric(6,2) not null check (horas_incluidas >= 0),
  precio          numeric(12,2) not null default 0 check (precio >= 0),
  moneda          char(3) not null default 'UYU',
  vence_en        date,
  estado          public.estado_plan not null default 'activo',
  creado_por      uuid references public.perfiles (id) on delete set null,
  creado_en       timestamptz not null default now(),
  unique (tenant_id, id),
  foreign key (tenant_id, alumno_id)  references public.alumnos (tenant_id, id) on delete restrict,
  foreign key (tenant_id, periodo_id) references public.periodos_lectivos (tenant_id, id) on delete restrict
);
create index planes_alumno_idx on public.planes_alumno (alumno_id, estado);

create table public.clases (
  id                    uuid primary key default gen_random_uuid(),
  tenant_id             uuid not null,
  docente_id            uuid not null,
  alumno_id             uuid not null,
  plan_id               uuid,
  inicio_at             timestamptz not null,
  fin_at                timestamptz not null,
  duracion_horas        numeric(5,2) generated always as
                          (round((extract(epoch from (fin_at - inicio_at)) / 3600)::numeric, 2)) stored,
  modalidad             public.modalidad_clase not null,
  ubicacion_o_url       text,
  buffer_traslado_min   int not null default 0 check (buffer_traslado_min between 0 and 240),
  bloque_inicio_at      timestamptz not null,
  bloque_fin_at         timestamptz not null,
  estado                public.estado_clase not null default 'agendada',
  tema_visto            text,
  tarea_asignada        text,
  observacion_visible   text,
  nota_interna          text,
  cancelada_en          timestamptz,
  cancelada_por         uuid references public.perfiles (id) on delete set null,
  excepcion_rb09_motivo text,
  reprogramaciones      int not null default 0,
  creado_por            uuid references public.perfiles (id) on delete set null,
  creado_en             timestamptz not null default now(),
  actualizado_en        timestamptz not null default now(),
  unique (tenant_id, id),
  check (fin_at > inicio_at),
  check (fin_at - inicio_at <= interval '8 hours'),
  foreign key (tenant_id, docente_id) references public.perfiles (tenant_id, id) on delete restrict,
  foreign key (tenant_id, alumno_id)  references public.alumnos (tenant_id, id) on delete restrict,
  foreign key (tenant_id, plan_id)    references public.planes_alumno (tenant_id, id) on delete restrict,
  -- El docente no puede tener dos bloques (clase + traslado) superpuestos.
  constraint clases_sin_solape_docente exclude using gist (
    docente_id with =,
    tstzrange(bloque_inicio_at, bloque_fin_at, '[)') with &&
  ) where (estado in ('agendada', 'realizada')),
  -- El alumno no puede tener dos clases superpuestas.
  constraint clases_sin_solape_alumno exclude using gist (
    alumno_id with =,
    tstzrange(inicio_at, fin_at, '[)') with &&
  ) where (estado in ('agendada', 'realizada'))
);
create index clases_docente_inicio_idx on public.clases (docente_id, inicio_at);
create index clases_alumno_inicio_idx  on public.clases (alumno_id, inicio_at);

create table public.clases_reprogramaciones (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null,
  clase_id        uuid not null,
  inicio_anterior timestamptz not null,
  fin_anterior    timestamptz not null,
  inicio_nuevo    timestamptz not null,
  fin_nuevo       timestamptz not null,
  realizado_por   uuid references public.perfiles (id) on delete set null,
  realizado_en    timestamptz not null default now(),
  foreign key (tenant_id, clase_id) references public.clases (tenant_id, id) on delete cascade
);

create table public.disponibilidad_docente (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null,
  docente_id  uuid not null,
  dia_semana  smallint not null check (dia_semana between 1 and 7), -- ISO: 1 = lunes
  hora_inicio time not null,
  hora_fin    time not null,
  modalidades public.modalidad_clase[] not null default '{online,sede,domicilio}',
  check (hora_fin > hora_inicio),
  foreign key (tenant_id, docente_id) references public.perfiles (tenant_id, id) on delete cascade
);

create table public.ledger_horas (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null,
  alumno_id       uuid not null,
  plan_id         uuid,
  clase_id        uuid,
  tipo_movimiento public.tipo_movimiento not null,
  horas_delta     numeric(6,2) not null,
  motivo          text,
  creado_por      uuid references public.perfiles (id) on delete set null,
  creado_en       timestamptz not null default now(),
  foreign key (tenant_id, alumno_id) references public.alumnos (tenant_id, id) on delete restrict,
  foreign key (tenant_id, plan_id)   references public.planes_alumno (tenant_id, id) on delete restrict,
  foreign key (tenant_id, clase_id)  references public.clases (tenant_id, id) on delete restrict,
  constraint ledger_signo_por_tipo check (
    case tipo_movimiento
      when 'CREDITO_PACK'              then horas_delta > 0
      when 'CREDITO_ABONO'             then horas_delta > 0
      when 'DEBITO_CLASE'              then horas_delta < 0
      when 'DEBITO_CANCELACION_TARDIA' then horas_delta < 0
      when 'REVERSO_DOCENTE'           then horas_delta > 0
      when 'EXTENSION_AUTO_PACK'       then horas_delta = 0
      when 'VENCIMIENTO_SEMESTRE'      then horas_delta <= 0
      when 'ARRASTRE_FERIADO'          then horas_delta <> 0
      when 'AJUSTE_MANUAL'             then horas_delta <> 0
    end
  ),
  constraint ledger_motivo_obligatorio check (
    tipo_movimiento not in ('REVERSO_DOCENTE', 'AJUSTE_MANUAL')
    or length(trim(coalesce(motivo, ''))) >= 5
  )
);
create index ledger_alumno_idx on public.ledger_horas (tenant_id, alumno_id);
create unique index ledger_un_movimiento_por_clase on public.ledger_horas (clase_id, tipo_movimiento)
  where tipo_movimiento in ('DEBITO_CLASE', 'DEBITO_CANCELACION_TARDIA', 'REVERSO_DOCENTE');

create table public.recursos_apps (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants (id) on delete cascade,
  titulo      text not null,
  descripcion text,
  tipo        public.tipo_recurso not null default 'mini_app',
  url_o_ruta  text not null check (url_o_ruta ~ '^(/apps/|https://)'),
  categoria   text,
  activo      boolean not null default true,
  creado_en   timestamptz not null default now(),
  unique (tenant_id, id)
);

create table public.asignaciones_recursos (
  id                    uuid primary key default gen_random_uuid(),
  tenant_id             uuid not null,
  alumno_id             uuid not null,
  recurso_id            uuid not null,
  clase_id              uuid,
  estado                public.estado_recurso not null default 'pendiente',
  ultima_interaccion_en timestamptz,
  asignado_por          uuid references public.perfiles (id) on delete set null,
  asignado_en           timestamptz not null default now(),
  unique nulls not distinct (alumno_id, recurso_id, clase_id),
  foreign key (tenant_id, alumno_id)  references public.alumnos (tenant_id, id) on delete restrict,
  foreign key (tenant_id, recurso_id) references public.recursos_apps (tenant_id, id) on delete restrict,
  foreign key (tenant_id, clase_id)   references public.clases (tenant_id, id) on delete set null (clase_id)
);

-- -----------------------------------------------------------------------------
-- Vista de saldos (siempre SUM sobre el ledger; respeta RLS del invocador)
-- -----------------------------------------------------------------------------
create view public.vista_saldos_alumnos
with (security_invoker = true) as
select
  l.tenant_id,
  l.alumno_id,
  sum(l.horas_delta)::numeric(8,2) as saldo_horas,
  max(l.creado_en)                 as ultimo_movimiento_en
from public.ledger_horas l
group by l.tenant_id, l.alumno_id;

-- -----------------------------------------------------------------------------
-- Helpers de autorización (security definer, search_path vacío)
-- -----------------------------------------------------------------------------
create function private.tenant_actual() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.tenant_id from public.perfiles p
  where p.id = auth.uid() and p.activo and p.rol <> 'pendiente'
$$;

create function private.rol_actual() returns public.rol_app
language sql stable security definer set search_path = '' as $$
  select p.rol from public.perfiles p
  where p.id = auth.uid() and p.activo and p.rol <> 'pendiente'
$$;

create function private.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.rol_actual() = 'admin', false)
$$;

create function private.es_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.rol_actual() in ('admin', 'docente'), false)
$$;

-- Staff con acceso al alumno: admin del tenant o docente asignado (docentes_alumnos).
create function private.es_mi_alumno(p_alumno uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.alumnos a
    where a.id = p_alumno
      and a.tenant_id = private.tenant_actual()
      and (
        private.es_admin()
        or (private.rol_actual() = 'docente' and exists (
              select 1 from public.docentes_alumnos da
              where da.alumno_id = a.id and da.docente_id = auth.uid()))
      )
  )
$$;

-- El propio alumno (con login) o uno de sus tutores vinculados.
create function private.es_alumno_propio_o_tutelado(p_alumno uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case private.rol_actual()
    when 'alumno' then exists (
      select 1 from public.alumnos a where a.id = p_alumno and a.perfil_id = auth.uid())
    when 'tutor' then exists (
      select 1 from public.vinculos_tutor_alumno v where v.alumno_id = p_alumno and v.tutor_id = auth.uid())
    else false
  end
$$;

create function private.puede_ver_alumno(p_alumno uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.es_mi_alumno(p_alumno) or private.es_alumno_propio_o_tutelado(p_alumno)
$$;

-- Perfiles visibles para un docente: staff del tenant + alumnos/tutores de sus alumnos.
create function private.docente_puede_ver_perfil(p_perfil uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.rol_actual() = 'docente' and exists (
    select 1 from public.perfiles p
    where p.id = p_perfil and p.tenant_id = private.tenant_actual()
      and (
        p.rol in ('admin', 'docente')
        or exists (select 1 from public.alumnos a
                   join public.docentes_alumnos da on da.alumno_id = a.id and da.docente_id = auth.uid()
                   where a.perfil_id = p.id)
        or exists (select 1 from public.vinculos_tutor_alumno v
                   join public.docentes_alumnos da on da.alumno_id = v.alumno_id and da.docente_id = auth.uid()
                   where v.tutor_id = p.id)
      )
  )
$$;

create function private.puede_gestionar_clase(p_tenant uuid, p_docente uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_tenant = private.tenant_actual()
     and (private.es_admin() or (private.rol_actual() = 'docente' and p_docente = auth.uid()))
$$;

create function private.assert_rol(p_perfil uuid, p_roles public.rol_app[], p_campo text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.perfiles where id = p_perfil and rol = any (p_roles)) then
    raise exception 'ROL_INVALIDO: % debe tener rol %', p_campo, p_roles using errcode = '23514';
  end if;
end $$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------

-- Alta automática de perfil al crearse un usuario (email, Google o invitación).
-- NUNCA se confía en raw_user_meta_data para rol/tenant: todo perfil nace "pendiente".
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, email, nombre_completo)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name',
             split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Solo un admin (o service_role / procesos internos) puede cambiar rol, tenant, activo o email.
create function private.proteger_campos_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role')
     or coalesce(auth.jwt() ->> 'role', '') = 'service_role' then
    return new;
  end if;
  if (new.id, new.rol, new.tenant_id, new.activo, new.email)
     is distinct from (old.id, old.rol, old.tenant_id, old.activo, old.email)
     and not private.es_admin() then
    raise exception 'SIN_PERMISO: solo un administrador puede cambiar rol, tenant o estado' using errcode = '42501';
  end if;
  if new.id = auth.uid() and new.rol is distinct from old.rol then
    raise exception 'SIN_PERMISO: no podés cambiar tu propio rol' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger perfiles_proteger_campos
  before update on public.perfiles
  for each row execute function private.proteger_campos_perfil();

-- es_menor derivado de la fecha de nacimiento y vínculo automático docente->alumno en INSERT.
create function private.alumnos_calcular_menor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.id is null then
      new.id := gen_random_uuid();
    end if;
    if private.rol_actual() = 'docente' and auth.uid() is not null then
      insert into public.docentes_alumnos (tenant_id, docente_id, alumno_id)
      values (new.tenant_id, auth.uid(), new.id)
      on conflict do nothing;
    end if;
  end if;
  if new.fecha_nacimiento is not null then
    new.es_menor := new.fecha_nacimiento > ((now() at time zone 'America/Montevideo')::date - interval '18 years');
  end if;
  if tg_op = 'UPDATE'
     and new.direccion_domicilio is distinct from old.direccion_domicilio
     and new.direccion_validada = old.direccion_validada then
    new.direccion_validada := false; -- dirección nueva ⇒ hay que volver a validarla
  end if;
  return new;
end $$;

create trigger alumnos_calcular_menor
  before insert or update on public.alumnos
  for each row execute function private.alumnos_calcular_menor();

create function private.vinculos_validar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_rol(new.tutor_id, array['tutor']::public.rol_app[], 'tutor_id');
  return new;
end $$;

create trigger vinculos_validar
  before insert or update on public.vinculos_tutor_alumno
  for each row execute function private.vinculos_validar();

create function private.docentes_alumnos_validar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_rol(new.docente_id, array['docente', 'admin']::public.rol_app[], 'docente_id');
  return new;
end $$;

create trigger docentes_alumnos_validar
  before insert or update on public.docentes_alumnos
  for each row execute function private.docentes_alumnos_validar();

-- Reglas de modalidad + cálculo del bloque con buffer de traslado.
create function private.clases_preparar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant public.tenants;
  v_alumno public.alumnos;
begin
  select * into v_tenant from public.tenants where id = new.tenant_id;
  select * into v_alumno from public.alumnos where id = new.alumno_id;

  perform private.assert_rol(new.docente_id, array['docente', 'admin']::public.rol_app[], 'docente_id');

  case new.modalidad
    when 'online' then
      new.buffer_traslado_min := 0;
      if coalesce(new.ubicacion_o_url, '') !~ '^https://' then
        raise exception 'MODALIDAD_ONLINE_REQUIERE_URL: indicá el link https de Zoom/Meet' using errcode = '23514';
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

create trigger clases_preparar
  before insert or update of inicio_at, fin_at, modalidad, ubicacion_o_url, buffer_traslado_min, alumno_id, docente_id
  on public.clases
  for each row execute function private.clases_preparar();

-- Al agendar, el alumno queda asignado al docente (para RLS "solo mis alumnos").
create function private.clases_vincular_docente() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.docentes_alumnos (tenant_id, docente_id, alumno_id)
  values (new.tenant_id, new.docente_id, new.alumno_id)
  on conflict do nothing;
  return new;
end $$;

create trigger clases_vincular_docente
  after insert on public.clases
  for each row execute function private.clases_vincular_docente();

-- Ledger inmutable: nunca UPDATE ni DELETE (ni siquiera service_role).
create function private.prohibir_modificacion() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'LEDGER_INMUTABLE: los movimientos no se editan ni se borran; registrá un movimiento compensatorio'
    using errcode = '42501';
end $$;

create trigger ledger_inmutable
  before update or delete on public.ledger_horas
  for each row execute function private.prohibir_modificacion();

create trigger ledger_inmutable_truncate
  before truncate on public.ledger_horas
  for each statement execute function private.prohibir_modificacion();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.tenants                 enable row level security;
alter table public.perfiles                enable row level security;
alter table public.alumnos                 enable row level security;
alter table public.vinculos_tutor_alumno   enable row level security;
alter table public.docentes_alumnos        enable row level security;
alter table public.periodos_lectivos       enable row level security;
alter table public.feriados                enable row level security;
alter table public.planes_alumno           enable row level security;
alter table public.clases                  enable row level security;
alter table public.clases_reprogramaciones enable row level security;
alter table public.disponibilidad_docente  enable row level security;
alter table public.ledger_horas            enable row level security;
alter table public.recursos_apps           enable row level security;
alter table public.asignaciones_recursos   enable row level security;

-- Defensa en profundidad: anon no tiene ningún privilegio sobre las tablas.
revoke all on all tables in schema public from anon;
revoke delete on public.tenants, public.perfiles, public.alumnos, public.planes_alumno, public.clases from authenticated;

-- tenants
create policy tenants_select on public.tenants for select to authenticated
  using (id = (select private.tenant_actual()));
create policy tenants_update on public.tenants for update to authenticated
  using (id = (select private.tenant_actual()) and (select private.es_admin()))
  with check (id = (select private.tenant_actual()));

-- perfiles
create policy perfiles_select on public.perfiles for select to authenticated
  using (
    id = (select auth.uid())
    or ((select private.es_admin()) and (tenant_id = (select private.tenant_actual()) or rol = 'pendiente'))
    or private.docente_puede_ver_perfil(id)
  );
create policy perfiles_update_propio on public.perfiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy perfiles_update_admin on public.perfiles for update to authenticated
  using ((select private.es_admin()) and (tenant_id = (select private.tenant_actual()) or rol = 'pendiente'))
  with check (tenant_id = (select private.tenant_actual()));

-- alumnos (solo staff; alumno/tutor acceden vía RPC portal_*)
create policy alumnos_select on public.alumnos for select to authenticated
  using (private.es_mi_alumno(id));
create policy alumnos_insert on public.alumnos for insert to authenticated
  with check (tenant_id = (select private.tenant_actual()) and (select private.es_staff()));
create policy alumnos_update on public.alumnos for update to authenticated
  using (private.es_mi_alumno(id))
  with check (tenant_id = (select private.tenant_actual()));

-- vínculos tutor ↔ alumno
create policy vinculos_select on public.vinculos_tutor_alumno for select to authenticated
  using (tutor_id = (select auth.uid()) or private.es_mi_alumno(alumno_id));
create policy vinculos_insert on public.vinculos_tutor_alumno for insert to authenticated
  with check (tenant_id = (select private.tenant_actual()) and private.es_mi_alumno(alumno_id));
create policy vinculos_delete on public.vinculos_tutor_alumno for delete to authenticated
  using (private.es_mi_alumno(alumno_id));

-- docentes ↔ alumnos
create policy docentes_alumnos_select on public.docentes_alumnos for select to authenticated
  using (docente_id = (select auth.uid())
         or ((select private.es_admin()) and tenant_id = (select private.tenant_actual())));
create policy docentes_alumnos_insert on public.docentes_alumnos for insert to authenticated
  with check ((select private.es_admin()) and tenant_id = (select private.tenant_actual()));
create policy docentes_alumnos_delete on public.docentes_alumnos for delete to authenticated
  using ((select private.es_admin()) and tenant_id = (select private.tenant_actual()));

-- períodos lectivos y feriados (lectura para miembros, escritura admin)
create policy periodos_select on public.periodos_lectivos for select to authenticated
  using (tenant_id = (select private.tenant_actual()));
create policy periodos_write on public.periodos_lectivos for all to authenticated
  using ((select private.es_admin()) and tenant_id = (select private.tenant_actual()))
  with check ((select private.es_admin()) and tenant_id = (select private.tenant_actual()));

create policy feriados_select on public.feriados for select to authenticated
  using (tenant_id = (select private.tenant_actual()));
create policy feriados_write on public.feriados for all to authenticated
  using ((select private.es_admin()) and tenant_id = (select private.tenant_actual()))
  with check ((select private.es_admin()) and tenant_id = (select private.tenant_actual()));

-- planes
create policy planes_select on public.planes_alumno for select to authenticated
  using (private.puede_ver_alumno(alumno_id));
create policy planes_insert on public.planes_alumno for insert to authenticated
  with check (tenant_id = (select private.tenant_actual()) and private.es_mi_alumno(alumno_id));
create policy planes_update on public.planes_alumno for update to authenticated
  using (private.es_mi_alumno(alumno_id))
  with check (tenant_id = (select private.tenant_actual()));

-- clases (solo staff; alumno/tutor acceden vía RPC portal_* sin nota_interna)
create policy clases_select on public.clases for select to authenticated
  using (private.puede_gestionar_clase(tenant_id, docente_id));
create policy clases_insert on public.clases for insert to authenticated
  with check (private.puede_gestionar_clase(tenant_id, docente_id) and private.es_mi_alumno(alumno_id));
create policy clases_update on public.clases for update to authenticated
  using (private.puede_gestionar_clase(tenant_id, docente_id))
  with check (private.puede_gestionar_clase(tenant_id, docente_id));

-- Los estados, horarios y campos de cancelación solo cambian vía RPC.
revoke insert, update on public.clases from authenticated;
grant insert (tenant_id, docente_id, alumno_id, plan_id, inicio_at, fin_at, modalidad,
              ubicacion_o_url, buffer_traslado_min, tema_visto, tarea_asignada,
              observacion_visible, nota_interna, creado_por)
  on public.clases to authenticated;
grant update (plan_id, tema_visto, tarea_asignada, observacion_visible, nota_interna)
  on public.clases to authenticated;

create policy reprogramaciones_select on public.clases_reprogramaciones for select to authenticated
  using (exists (select 1 from public.clases c where c.id = clase_id));
revoke insert, update, delete on public.clases_reprogramaciones from authenticated;

-- disponibilidad
create policy disponibilidad_select on public.disponibilidad_docente for select to authenticated
  using (tenant_id = (select private.tenant_actual()));
create policy disponibilidad_write on public.disponibilidad_docente for all to authenticated
  using (private.puede_gestionar_clase(tenant_id, docente_id))
  with check (private.puede_gestionar_clase(tenant_id, docente_id));

-- ledger (lectura; escritura exclusiva por RPC security definer)
create policy ledger_select on public.ledger_horas for select to authenticated
  using (private.puede_ver_alumno(alumno_id));
revoke insert, update, delete, truncate on public.ledger_horas from authenticated;

-- recursos
create policy recursos_select on public.recursos_apps for select to authenticated
  using (tenant_id = (select private.tenant_actual()) and (activo or (select private.es_staff())));
create policy recursos_write on public.recursos_apps for all to authenticated
  using ((select private.es_staff()) and tenant_id = (select private.tenant_actual()))
  with check ((select private.es_staff()) and tenant_id = (select private.tenant_actual()));

create policy asignaciones_select on public.asignaciones_recursos for select to authenticated
  using (private.puede_ver_alumno(alumno_id));
create policy asignaciones_insert on public.asignaciones_recursos for insert to authenticated
  with check (tenant_id = (select private.tenant_actual()) and private.es_mi_alumno(alumno_id));
create policy asignaciones_delete on public.asignaciones_recursos for delete to authenticated
  using (private.es_mi_alumno(alumno_id));
revoke update on public.asignaciones_recursos from authenticated;

-- -----------------------------------------------------------------------------
-- RPC: cancelar_clase (la hora la decide el servidor)
-- -----------------------------------------------------------------------------
create function public.cancelar_clase(p_clase_id uuid, p_motivo text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clase   public.clases;
  v_min     int;
  v_estado  public.estado_clase;
  v_ahora   timestamptz := now();
  v_debito  numeric(6,2) := 0;
begin
  select * into v_clase from public.clases where id = p_clase_id for update;

  if not found
     or not (private.puede_gestionar_clase(v_clase.tenant_id, v_clase.docente_id)
             or private.es_alumno_propio_o_tutelado(v_clase.alumno_id)) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  if v_clase.estado <> 'agendada' then
    raise exception 'CLASE_NO_CANCELABLE: la clase está en estado %', v_clase.estado using errcode = '22023';
  end if;
  if v_clase.inicio_at <= v_ahora and not private.es_staff() then
    raise exception 'CLASE_YA_INICIADA' using errcode = '22023';
  end if;

  select minutos_cancelacion into v_min from public.tenants where id = v_clase.tenant_id;

  if private.es_staff() then
    v_estado := 'cancelada_docente';
  elsif v_clase.inicio_at - v_ahora >= make_interval(mins => v_min) then
    v_estado := 'cancelada_en_termino';
  else
    v_estado := 'cancelada_fuera_termino';
  end if;

  update public.clases
     set estado = v_estado, cancelada_en = v_ahora, cancelada_por = auth.uid(), actualizado_en = v_ahora
   where id = p_clase_id;

  if v_estado = 'cancelada_fuera_termino' then
    v_debito := -v_clase.duracion_horas;
    insert into public.ledger_horas (tenant_id, alumno_id, plan_id, clase_id, tipo_movimiento, horas_delta, motivo, creado_por)
    values (v_clase.tenant_id, v_clase.alumno_id, v_clase.plan_id, v_clase.id, 'DEBITO_CANCELACION_TARDIA', v_debito,
            coalesce(nullif(trim(p_motivo), ''), format('Cancelación con menos de %s min de anticipación', v_min)),
            auth.uid());
  end if;

  return jsonb_build_object(
    'clase_id',          v_clase.id,
    'estado',            v_estado,
    'cancelada_en',      v_ahora,
    'minutos_restantes', floor(extract(epoch from (v_clase.inicio_at - v_ahora)) / 60),
    'minutos_corte',     v_min,
    'horas_descontadas', abs(v_debito)
  );
end $$;

-- -----------------------------------------------------------------------------
-- RPC: revertir_cancelacion_tardia (RB-09)
-- -----------------------------------------------------------------------------
create function public.revertir_cancelacion_tardia(p_clase_id uuid, p_motivo text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clase  public.clases;
  v_debito public.ledger_horas;
begin
  select * into v_clase from public.clases where id = p_clase_id for update;

  if not found or not private.puede_gestionar_clase(v_clase.tenant_id, v_clase.docente_id) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_motivo, ''))) < 5 then
    raise exception 'MOTIVO_OBLIGATORIO: indicá un motivo (mínimo 5 caracteres)' using errcode = '22023';
  end if;
  if v_clase.estado <> 'cancelada_fuera_termino' then
    raise exception 'NO_REVERTIBLE: solo se revierten cancelaciones fuera de término' using errcode = '22023';
  end if;

  select * into v_debito from public.ledger_horas
   where clase_id = p_clase_id and tipo_movimiento = 'DEBITO_CANCELACION_TARDIA';
  if not found then
    raise exception 'NO_REVERTIBLE: no hay descuento para revertir' using errcode = '22023';
  end if;

  begin
    insert into public.ledger_horas (tenant_id, alumno_id, plan_id, clase_id, tipo_movimiento, horas_delta, motivo, creado_por)
    values (v_clase.tenant_id, v_clase.alumno_id, v_debito.plan_id, v_clase.id, 'REVERSO_DOCENTE',
            abs(v_debito.horas_delta), trim(p_motivo), auth.uid());
  exception when unique_violation then
    raise exception 'YA_REVERTIDA: esta cancelación ya fue revertida' using errcode = '22023';
  end;

  update public.clases
     set excepcion_rb09_motivo = trim(p_motivo), actualizado_en = now()
   where id = p_clase_id;

  return jsonb_build_object(
    'clase_id',        v_clase.id,
    'horas_devueltas', abs(v_debito.horas_delta),
    'motivo',          trim(p_motivo)
  );
end $$;

revoke all on function public.cancelar_clase(uuid, text) from public, anon;
revoke all on function public.revertir_cancelacion_tardia(uuid, text) from public, anon;
grant execute on function public.cancelar_clase(uuid, text) to authenticated;
grant execute on function public.revertir_cancelacion_tardia(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: mi_perfil (datos mínimos del usuario actual para el ruteo por rol)
-- -----------------------------------------------------------------------------
create function public.mi_perfil()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'rol', p.rol, 'activo', p.activo, 'nombre_completo', p.nombre_completo,
    'email', p.email, 'tenant_id', p.tenant_id, 'tenant_nombre', t.nombre
  )
  from public.perfiles p
  left join public.tenants t on t.id = p.tenant_id
  where p.id = auth.uid()
$$;

revoke all on function public.mi_perfil() from public, anon;
grant execute on function public.mi_perfil() to authenticated;
