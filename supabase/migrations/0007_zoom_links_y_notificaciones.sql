-- =============================================================================
-- 0007_zoom_links_y_notificaciones.sql
-- Agrega metadatos opcionales de Zoom y Google Calendar en public.clases y
-- actualiza portal_proximas_clases() para exponer zoom_meeting_id y
-- zoom_passcode al alumno/tutor manteniendo el enmascaramiento de domicilios.
-- =============================================================================

set search_path = public, extensions;

alter table public.clases
  add column if not exists zoom_meeting_id text,
  add column if not exists zoom_numeric_id text,
  add column if not exists zoom_passcode text,
  add column if not exists google_calendar_event_id text;

drop function if exists public.portal_proximas_clases();

create function public.portal_proximas_clases()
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
  minutos_corte   int,
  zoom_meeting_id text,
  zoom_passcode   text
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
    t.minutos_cancelacion as minutos_corte,
    c.zoom_meeting_id as zoom_meeting_id,
    c.zoom_passcode   as zoom_passcode
  from public.clases c
  join public.alumnos a  on a.id = c.alumno_id
  join public.perfiles d on d.id = c.docente_id
  join public.tenants t  on t.id = c.tenant_id
  where c.estado = 'agendada'
    and c.fin_at >= now() - interval '2 hours'
    and private.es_alumno_propio_o_tutelado(c.alumno_id)
  order by c.inicio_at asc
$$;

revoke all on function public.portal_proximas_clases() from public, anon;
grant execute on function public.portal_proximas_clases() to authenticated;
