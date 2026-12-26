-- =============================================================================
-- 0006_horarios_lun_sab_7a23_casa_lv_7a12.sql
-- Actualiza el horario semanal por defecto a:
--   - Lunes a Sábado (1..6): 07:00 – 23:00 (Zoom / Online y A domicilio)
--   - Lunes a Viernes (1..5): 07:00 – 12:00 (En casa / Sede)
--   - Domingo (7): sin disponibilidad
-- Idempotente y seguro: solo actualiza filas de disponibilidad_docente;
-- no borra alumnos, clases ni saldos.
-- =============================================================================

set search_path = public, extensions;

do $$
declare
  v_rec     record;
  v_tenant  record;
  v_docente uuid;
begin
  -- 1. Actualizar cada docente que ya tiene filas cargadas en disponibilidad_docente
  for v_rec in
    select distinct tenant_id, docente_id
    from public.disponibilidad_docente
  loop
    delete from public.disponibilidad_docente
     where tenant_id = v_rec.tenant_id
       and docente_id = v_rec.docente_id
       and dia_semana between 1 and 6;

    insert into public.disponibilidad_docente (
      tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
    )
    select v_rec.tenant_id, v_rec.docente_id, d, '07:00'::time, '23:00'::time,
           array['online', 'domicilio']::public.modalidad_clase[]
    from generate_series(1, 6) as d;

    insert into public.disponibilidad_docente (
      tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
    )
    select v_rec.tenant_id, v_rec.docente_id, d, '07:00'::time, '12:00'::time,
           array['sede']::public.modalidad_clase[]
    from generate_series(1, 5) as d;
  end loop;

  -- 2. Para cualquier tenant que todavía no tenga disponibilidad cargada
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
        select v_tenant.id, v_docente, d, '07:00'::time, '23:00'::time,
               array['online', 'domicilio']::public.modalidad_clase[]
        from generate_series(1, 6) as d;

        insert into public.disponibilidad_docente (
          tenant_id, docente_id, dia_semana, hora_inicio, hora_fin, modalidades
        )
        select v_tenant.id, v_docente, d, '07:00'::time, '12:00'::time,
               array['sede']::public.modalidad_clase[]
        from generate_series(1, 5) as d;
      end if;
    end if;
  end loop;
end $$;
