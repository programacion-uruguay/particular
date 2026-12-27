-- =============================================================================
-- 0009_portal_guardar_zoom.sql · Idempotente
-- Asegura columnas Zoom/Calendar en public.clases y crea la RPC segura
-- portal_guardar_enlace_zoom() para guardar reuniones Zoom recién generadas
-- desde /portal o /docente incluso cuando falta SUPABASE_SERVICE_ROLE_KEY.
-- =============================================================================

set search_path = public, extensions;

alter table public.clases
  add column if not exists zoom_meeting_id text,
  add column if not exists zoom_numeric_id text,
  add column if not exists zoom_passcode text,
  add column if not exists google_calendar_event_id text;

create or replace function public.portal_guardar_enlace_zoom(
  p_clase_id                 uuid,
  p_url                      text,
  p_zoom_meeting_id          text default null,
  p_zoom_numeric_id          text default null,
  p_zoom_passcode            text default null,
  p_google_calendar_event_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clase   public.clases;
  v_url     text := trim(coalesce(p_url, ''));
  v_staff   boolean := coalesce(private.es_staff(), false);
begin
  if auth.uid() is null then
    raise exception 'NO_AUTENTICADO' using errcode = '42501';
  end if;

  select *
  into v_clase
  from public.clases
  where id = p_clase_id
  for update;

  if not found or not private.puede_ver_alumno(v_clase.alumno_id) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  if v_clase.estado <> 'agendada' or v_clase.modalidad <> 'online' then
    raise exception 'CLASE_NO_ONLINE_AGENDADA' using errcode = '22023';
  end if;

  if not v_staff then
    if v_clase.ubicacion_o_url is not null then
      raise exception 'ENLACE_YA_CONFIGURADO' using errcode = '42501';
    end if;

    if v_url !~* '^https://([a-z0-9-]+\.)?zoom\.us/' then
      raise exception 'URL_ZOOM_INVALIDA' using errcode = '22023';
    end if;
  else
    if v_url !~* '^https://' then
      raise exception 'URL_INVALIDA' using errcode = '22023';
    end if;
  end if;

  update public.clases
  set
    ubicacion_o_url          = v_url,
    zoom_meeting_id          = coalesce(nullif(trim(p_zoom_meeting_id), ''), zoom_meeting_id),
    zoom_numeric_id          = coalesce(nullif(trim(p_zoom_numeric_id), ''), zoom_numeric_id),
    zoom_passcode            = coalesce(nullif(trim(p_zoom_passcode), ''), zoom_passcode),
    google_calendar_event_id = coalesce(nullif(trim(p_google_calendar_event_id), ''), google_calendar_event_id),
    actualizado_en           = now()
  where id = v_clase.id;

  return jsonb_build_object(
    'clase_id', v_clase.id,
    'ubicacion_o_url', v_url
  );
end;
$$;

revoke all on function public.portal_guardar_enlace_zoom(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.portal_guardar_enlace_zoom(uuid, text, text, text, text, text) to authenticated;
