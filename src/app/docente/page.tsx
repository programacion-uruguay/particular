import {
  AlertTriangle,
  Building2,
  CalendarClock,
  ExternalLink,
  Home,
  Users,
  Video,
} from "lucide-react";
import { requireStaff } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { isZoomAppsScriptConfigured } from "@/lib/env";
import { fechaHaceHorasIso, formatearFechaHoraUY, formatearHoraUY } from "@/lib/time";
import {
  AgendarClaseForm,
  type AlumnoOpcion,
} from "@/components/docente/AgendarClaseForm";
import { ClaseAccionesDocente } from "@/components/docente/ClaseAccionesDocente";
import { AlumnosGestionPanel } from "@/components/docente/AlumnosGestionPanel";
import {
  DisponibilidadDocentePanel,
  type BloqueEditable,
} from "@/components/docente/DisponibilidadDocentePanel";
import { CopiarEnlaceButton } from "@/components/agenda/CopiarEnlaceButton";

const MODALIDAD_META = {
  online: {
    label: "Zoom / Online",
    icono: Video,
    clase: "bg-blue-50 text-blue-700 border-blue-200",
  },
  sede: {
    label: "En casa (La Blanqueada)",
    icono: Building2,
    clase: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  domicilio: {
    label: "Domicilio",
    icono: Home,
    clase: "bg-amber-50 text-amber-700 border-amber-200",
  },
} as const;

const ESTADO_LABEL: Record<string, string> = {
  agendada: "Agendada",
  realizada: "Realizada",
  ausente: "Ausente",
  cancelada_en_termino: "Cancelada en término",
  cancelada_fuera_termino: "Cancelada fuera de término",
  cancelada_docente: "Cancelada por docente",
  cancelada_feriado: "Feriado",
};

export default async function DocenteDashboardPage() {
  const perfil = await requireStaff();
  const supabase = await createClient();

  const hace2Dias = fechaHaceHorasIso(48);
  const zoomAutoDisponible = isZoomAppsScriptConfigured();

  const [alumnosRes, clasesRes, saldosRes, dispRes, tenantRes] = await Promise.all([
    supabase
      .from("alumnos")
      .select(
        "id, nombre_completo, instituto, curso, es_menor, direccion_validada, activo",
        { count: "exact" },
      )
      .eq("activo", true)
      .order("nombre_completo", { ascending: true }),
    supabase
      .from("clases")
      .select(
        "id, inicio_at, fin_at, modalidad, ubicacion_o_url, zoom_meeting_id, zoom_passcode, buffer_traslado_min, estado, excepcion_rb09_motivo, alumnos(nombre_completo)",
      )
      .gte("inicio_at", hace2Dias)
      .order("inicio_at", { ascending: true })
      .limit(20),
    supabase.from("vista_saldos_alumnos").select("alumno_id, saldo_horas"),
    supabase
      .from("disponibilidad_docente")
      .select("dia_semana, hora_inicio, hora_fin, modalidades")
      .eq("docente_id", perfil.id)
      .order("dia_semana", { ascending: true }),
    perfil.tenant_id
      ? supabase
          .from("tenants")
          .select("url_online_default")
          .eq("id", perfil.tenant_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const alumnosRaw = alumnosRes.data ?? [];
  let clases = clasesRes.data ?? [];
  if (clasesRes.error) {
    const fallbackClases = await supabase
      .from("clases")
      .select(
        "id, inicio_at, fin_at, modalidad, ubicacion_o_url, buffer_traslado_min, estado, excepcion_rb09_motivo, alumnos(nombre_completo)",
      )
      .gte("inicio_at", hace2Dias)
      .order("inicio_at", { ascending: true })
      .limit(20);
    clases = (fallbackClases.data ?? []).map((c) => ({
      ...c,
      zoom_meeting_id: null,
      zoom_passcode: null,
    }));
  }
  const saldos = saldosRes.data ?? [];
  const bloquesIniciales: BloqueEditable[] = (dispRes.data ?? []).map((b) => ({
    dia_semana: b.dia_semana,
    hora_inicio: b.hora_inicio,
    hora_fin: b.hora_fin,
    modalidades: b.modalidades,
  }));
  const urlOnlineDefaultInicial = tenantRes.data?.url_online_default ?? "";
  const saldoPorAlumno = new Map(
    saldos.map((s) => [s.alumno_id, Number(s.saldo_horas ?? 0)]),
  );

  const alumnosOpciones: AlumnoOpcion[] = alumnosRaw.map((a) => ({
    id: a.id,
    nombre_completo: a.nombre_completo,
    instituto: a.instituto,
    curso: a.curso,
    direccion_validada: a.direccion_validada,
    saldo_horas: saldoPorAlumno.get(a.id) ?? 0,
  }));

  const proximasAgendadas = clases.filter((c) => c.estado === "agendada");
  const zoomActivos = proximasAgendadas.filter(
    (c) => c.modalidad === "online" && c.ubicacion_o_url?.startsWith("https://"),
  );
  const alumnosSaldoBajo = alumnosOpciones.filter(
    (a) => a.saldo_horas <= 1,
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Hola, {perfil.nombre_completo || perfil.email}
        </h1>
        <p className="text-sm text-muted">
          {perfil.rol === "admin"
            ? "Agenda de la academia · "
            : "Tu agenda y tus alumnos · "}
          Horario oficial America/Montevideo.
        </p>
      </div>

      {/* Métricas */}
      <section className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-medium uppercase tracking-wide">
              Alumnos activos
            </span>
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold">{alumnosOpciones.length}</p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-medium uppercase tracking-wide">
              Clases agendadas
            </span>
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold">{proximasAgendadas.length}</p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-medium uppercase tracking-wide">
              Saldo ≤ 1 h
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${alumnosSaldoBajo > 0 ? "text-amber-600" : ""}`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-3 text-3xl font-bold">{alumnosSaldoBajo}</p>
        </article>
      </section>

      {/* Sección rápida: Enlaces de Zoom activos */}
      {zoomActivos.length > 0 ? (
        <section className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-5">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">
              Enlaces de Zoom activos
            </h2>
          </div>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {zoomActivos.map((clase) => {
              const alumnoObj = Array.isArray(clase.alumnos)
                ? clase.alumnos[0]
                : clase.alumnos;
              return (
                <li
                  key={clase.id}
                  className="rounded-xl border border-border bg-surface p-3 text-xs"
                >
                  <p className="font-semibold text-foreground">
                    {alumnoObj?.nombre_completo ?? "Alumno"}
                  </p>
                  <p className="font-mono text-[11px] text-muted">
                    {formatearFechaHoraUY(clase.inicio_at)} –{" "}
                    {formatearHoraUY(clase.fin_at)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <a
                      href={clase.ubicacion_o_url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover"
                    >
                      Abrir en Zoom
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <CopiarEnlaceButton url={clase.ubicacion_o_url!} />
                  </div>
                  {clase.zoom_meeting_id || clase.zoom_passcode ? (
                    <p className="mt-1.5 font-mono text-[11px] text-muted">
                      {clase.zoom_meeting_id ? `ID: ${clase.zoom_meeting_id}` : ""}
                      {clase.zoom_meeting_id && clase.zoom_passcode ? " · " : ""}
                      {clase.zoom_passcode ? `Código: ${clase.zoom_passcode}` : ""}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Columna principal: Agendar + Agenda */}
        <div className="space-y-6 lg:col-span-7">
          <AgendarClaseForm
            alumnos={alumnosOpciones}
            zoomAutoDisponible={zoomAutoDisponible}
          />

          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">Agenda reciente y próxima</h2>
            <p className="mt-1 text-xs text-muted">
              Registrá asistencia post-clase (descuenta horas) o revertí cancelaciones
              tardías en 1 clic (RB-09).
            </p>

            {clases.length === 0 ? (
              <p className="mt-6 rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
                No hay clases cargadas en la agenda todavía.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {clases.map((clase) => {
                  const meta = MODALIDAD_META[clase.modalidad];
                  const Icon = meta.icono;
                  const alumnoObj = Array.isArray(clase.alumnos)
                    ? clase.alumnos[0]
                    : clase.alumnos;
                  const tieneZoomUrl =
                    clase.modalidad === "online" &&
                    clase.ubicacion_o_url?.startsWith("https://");

                  return (
                    <li key={clase.id} className="py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {alumnoObj?.nombre_completo ?? "Alumno"}
                          </p>
                          <p className="font-mono text-xs text-muted">
                            {formatearFechaHoraUY(clase.inicio_at)} –{" "}
                            {formatearHoraUY(clase.fin_at)}
                            {clase.buffer_traslado_min > 0
                              ? ` · Buffer ±${clase.buffer_traslado_min} min`
                              : ""}
                          </p>
                          {tieneZoomUrl ? (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <a
                                href={clase.ubicacion_o_url!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-accent-hover"
                              >
                                Abrir en Zoom
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                              <CopiarEnlaceButton
                                url={clase.ubicacion_o_url!}
                                className="py-1 text-[11px]"
                              />
                              {clase.zoom_meeting_id || clase.zoom_passcode ? (
                                <span className="font-mono text-[11px] text-muted">
                                  {clase.zoom_meeting_id
                                    ? `ID: ${clase.zoom_meeting_id}`
                                    : ""}
                                  {clase.zoom_meeting_id && clase.zoom_passcode
                                    ? " · "
                                    : ""}
                                  {clase.zoom_passcode
                                    ? `Cód: ${clase.zoom_passcode}`
                                    : ""}
                                </span>
                              ) : null}
                            </div>
                          ) : clase.ubicacion_o_url ? (
                            <p className="mt-0.5 text-xs text-muted truncate max-w-md">
                              {clase.ubicacion_o_url}
                            </p>
                          ) : clase.modalidad === "online" && clase.estado === "agendada" ? (
                            <p className="mt-0.5 text-xs text-amber-700">
                              Sin enlace de videollamada cargado todavía.
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.clase}`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {meta.label}
                          </span>
                          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted">
                            {ESTADO_LABEL[clase.estado] ?? clase.estado}
                          </span>
                        </div>
                      </div>

                      {clase.excepcion_rb09_motivo ? (
                        <p className="mt-1.5 text-xs text-emerald-700">
                          RB-09 revertida: {clase.excepcion_rb09_motivo}
                        </p>
                      ) : null}

                      <ClaseAccionesDocente
                        claseId={clase.id}
                        estado={clase.estado}
                        yaRevertida={Boolean(clase.excepcion_rb09_motivo)}
                        modalidad={clase.modalidad}
                        ubicacionUrl={clase.ubicacion_o_url}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Columna lateral: Alumnos, saldos, packs, domicilios y disponibilidad semanal */}
        <div className="space-y-6 lg:col-span-5">
          <AlumnosGestionPanel alumnos={alumnosOpciones} />
          <DisponibilidadDocentePanel
            bloquesIniciales={bloquesIniciales}
            urlOnlineDefaultInicial={urlOnlineDefaultInicial}
            esAdmin={perfil.rol === "admin"}
          />
        </div>
      </div>
    </div>
  );
}
