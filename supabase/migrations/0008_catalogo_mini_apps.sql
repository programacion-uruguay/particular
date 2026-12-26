-- =============================================================================
-- 0008_catalogo_mini_apps.sql · Fase 4: Catálogo de 11 Mini-apps Interactivas
-- Idempotente y sin operaciones destructivas.
--   · Siembra las 11 mini-apps portadas desde legacy/ en cada tenant existente
--   · RPC portal_asignaciones_recursos() (privacidad de menores, cero PII extra)
--   · RPC portal_actualizar_estado_recurso() (alumno/tutor/staff actualiza estado)
-- =============================================================================

set search_path = public, extensions;

-- 1. Semilla idempotente de las 11 mini-apps para cada tenant existente
insert into public.recursos_apps (
  tenant_id,
  titulo,
  descripcion,
  tipo,
  url_o_ruta,
  categoria,
  activo
)
select
  t.id,
  v.titulo,
  v.descripcion,
  'mini_app'::public.tipo_recurso,
  v.url_o_ruta,
  v.categoria,
  true
from public.tenants t
cross join (
  values
    (
      'Visualizador de Algoritmos',
      'Árbol Binario de Búsqueda (ABB), Lista Enlazada, Ordenamiento y Búsqueda Binaria interactivos.',
      '/apps/algoritmos/index.html',
      'Algoritmos'
    ),
    (
      'TAD Pila (LIFO)',
      'Simulador visual de apilar, desapilar y puntero tope en O(1) con código C/C++.',
      '/apps/tad-pila/index.html',
      'Estructuras'
    ),
    (
      'Ordenamiento con Cartas Españolas',
      'Burbuja, Selección, Inserción, QuickSort y Merge Sort paso a paso con debugger en vivo.',
      '/apps/ordenamiento-cartas/index.html',
      'Algoritmos'
    ),
    (
      'Búsqueda Binaria con Cartas',
      'Visualizá los punteros IZQ, MEDIO y DER en O(log n) con debugger flotante.',
      '/apps/busqueda-binaria-cartas/index.html',
      'Algoritmos'
    ),
    (
      'PseudoUY (PSeInt Online)',
      'Editor y ejecutor de pseudocódigo en español compatible con PSeInt y traducción a JS.',
      '/apps/pseint/index.html',
      'Programación'
    ),
    (
      'Tabla Comparativa de TADs',
      'Compará caso promedio y peor caso de Lista, Lista Ordenada, ABB, HashTable, Cola y Pila.',
      '/apps/tabla-tad/index.html',
      'Estructuras'
    ),
    (
      'TAD Cola (FIFO)',
      'Simulador de encolar por fondo y desencolar por frente con punteros en O(1).',
      '/apps/tad-cola/index.html',
      'Estructuras'
    ),
    (
      'TAD Lista Ordenada',
      'Inserción, búsqueda y eliminación manteniendo siempre el orden creciente.',
      '/apps/tad-lista-ordenada/index.html',
      'Estructuras'
    ),
    (
      'TAD HashTable (Cubetas)',
      'Hash abierto con cubetas, función h(x) = |x| % M y manejo visual de colisiones.',
      '/apps/tad-hashtable/index.html',
      'Estructuras'
    ),
    (
      'Sandbox de Algoritmos (JS)',
      'Editor y consola JavaScript con ejemplos listos de búsqueda binaria, factorial y burbuja.',
      '/apps/sandbox-js/index.html',
      'Programación'
    ),
    (
      'Conversor Numérico',
      'Convertí en tiempo real entre Decimal (base 10), Binario (base 2) y Hexadecimal (base 16).',
      '/apps/conversor-numerico/index.html',
      'Herramientas'
    )
) as v(titulo, descripcion, url_o_ruta, categoria)
where not exists (
  select 1
  from public.recursos_apps r
  where r.tenant_id = t.id
    and r.url_o_ruta = v.url_o_ruta
);

-- 2. RPC: asignaciones de mini-apps visibles para el alumno o tutor autenticado
create or replace function public.portal_asignaciones_recursos()
returns table (
  asignacion_id         uuid,
  alumno_id             uuid,
  alumno_nombre         text,
  recurso_id            uuid,
  titulo                text,
  descripcion           text,
  url_o_ruta            text,
  categoria             text,
  estado                public.estado_recurso,
  asignado_en           timestamptz,
  ultima_interaccion_en timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    ar.id as asignacion_id,
    ar.alumno_id,
    a.nombre_completo as alumno_nombre,
    r.id as recurso_id,
    r.titulo,
    r.descripcion,
    r.url_o_ruta,
    r.categoria,
    ar.estado,
    ar.asignado_en,
    ar.ultima_interaccion_en
  from public.asignaciones_recursos ar
  join public.alumnos a on a.id = ar.alumno_id and a.tenant_id = ar.tenant_id
  join public.recursos_apps r on r.id = ar.recurso_id and r.tenant_id = ar.tenant_id
  where ar.tenant_id = (select private.tenant_actual())
    and r.activo = true
    and private.es_alumno_propio_o_tutelado(ar.alumno_id)
  order by
    case ar.estado
      when 'pendiente' then 0
      when 'en_curso' then 1
      else 2
    end,
    ar.asignado_en desc;
$$;

revoke all on function public.portal_asignaciones_recursos() from public;
grant execute on function public.portal_asignaciones_recursos() to authenticated;

-- 3. RPC: actualizar estado de progreso de una asignación (update directo revocado)
create or replace function public.portal_actualizar_estado_recurso(
  p_asignacion_id uuid,
  p_estado        public.estado_recurso
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_asig public.asignaciones_recursos;
begin
  if auth.uid() is null then
    raise exception 'NO_AUTENTICADO' using errcode = '42501';
  end if;

  select *
  into v_asig
  from public.asignaciones_recursos
  where id = p_asignacion_id
  for update;

  if not found or not private.puede_ver_alumno(v_asig.alumno_id) then
    raise exception 'SIN_PERMISO' using errcode = '42501';
  end if;

  update public.asignaciones_recursos
  set
    estado = p_estado,
    ultima_interaccion_en = now()
  where id = p_asignacion_id
  returning * into v_asig;

  return jsonb_build_object(
    'asignacion_id', v_asig.id,
    'estado', v_asig.estado,
    'ultima_interaccion_en', v_asig.ultima_interaccion_en
  );
end;
$$;

revoke all on function public.portal_actualizar_estado_recurso(uuid, public.estado_recurso) from public;
grant execute on function public.portal_actualizar_estado_recurso(uuid, public.estado_recurso) to authenticated;
