import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ExternalLink,
  Home,
  Layers,
  ShieldCheck,
  Video,
  Wallet,
} from "lucide-react";
import {
  necesitaCompletarRegistroAlumno,
  requirePortal,
} from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { formatearHoras } from "@/lib/money";
import { formatearFechaHoraUY, formatearHoraUY } from "@/lib/time";
import { isZoomAppsScriptConfigured } from "@/lib/env";
import { sincronizarReservaConAppsScript } from "@/lib/zoom-apps-script";
import { CancelarClaseButton } from "@/components/portal/CancelarClaseButton";
import { CopiarEnlaceButton } from "@/components/agenda/CopiarEnlaceButton";
import { CuponerasModal } from "@/components/portal/CuponerasModal";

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
    label: "A domicilio",
    icono: Home,
    clase: "bg-amber-50 text-amber-700 border-amber-200",
  },
} as const;

export default async function PortalHomePage() {
  const perfil = await requirePortal();

  if (necesitaCompletarRegistroAlumno(perfil)) {
    redirect("/portal/completar-perfil");
  }

  const supabase = await createClient();

  // Privacidad de menores: el portal lee solo vista_saldos_alumnos y RPCs seguras.
  const [saldosRes, proximasRes, asignacionesRes] = await Promise.all([
    supabase
      .from("vista_saldos_alumnos")
      .select("alumno_id, saldo_horas, ultimo_movimiento_en")
      .order("saldo_horas", { ascending: false }),
    supabase.rpc("portal_proximas_clases"),
    supabase.rpc("portal_asignaciones_recursos"),
  ]);

  const listaSaldos = saldosRes.data ?? [];
  const proximasClases = proximasRes.data ?? [];

  const erroresZoomPorClase = new Map<string, string>();
  const pendientesZoom = proximasClases.filter(
    (c) => c.modalidad === "online" && !c.ubicacion_o_url?.startsWith("https://"),
  );

  if (pendientesZoom.length > 0 && isZoomAppsScriptConfigured()) {
    const syncs = await Promise.all(
      pendientesZoom.map(async (c) => ({
        claseId: c.clase_id,
        res: await sincronizarReservaConAppsScript(c.clase_id, {
          soloSiPendiente: true,
          bookerEmail: perfil.email ?? undefined,
        }),
      })),
    );

    for (const { claseId, res } of syncs) {
      if (res.ok && res.joinUrl?.startsWith("https://")) {
        const target = proximasClases.find((c) => c.clase_id === claseId);
        if (target) {
          target.ubicacion_o_url = res.joinUrl;
          if (
            res.meetingId &&
            res.meetingId !== "Presencial" &&
            res.meetingId !== "Enlace manual"
          ) {
            target.zoom_meeting_id = res.meetingId;
          }
          if (res.passcode && res.passcode !== "-") {
            target.zoom_passcode = res.passcode;
          }
        }
      } else if (res.error) {
        erroresZoomPorClase.set(claseId, res.error);
      }
    }
  }

  const appsPendientes = (asignacionesRes.data ?? []).filter(
    (a) => a.estado !== "completado",
  ).length;
  const clasesZoom = proximasClases.filter((c) => c.modalidad === "online");
  const clasesPresenciales = proximasClases.filter(
    (c) => c.modalidad === "sede" || c.modalidad === "domicilio",
  );

  const saldoTotal = listaSaldos.reduce(
    (acc, item) => acc + Number(item.saldo_horas ?? 0),
    0,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/90 p-4 shadow-xs sm:px-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Hola, {perfil.nombre_completo || perfil.email}
          </h1>
          <p className="mt-0.5 text-xs text-muted sm:text-sm">
            {perfil.rol === "tutor"
              ? "Enlaces de Zoom, fechas presenciales, reservas y saldo."
              : "Tus enlaces de Zoom, fechas confirmadas y saldo de horas."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/portal/agendar"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shadow-sm shadow-blue-600/20 transition hover:brightness-110"
          >
            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
            + Agendar clase
          </Link>

          <Link
            href="/portal/apps"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground whitespace-nowrap transition hover:bg-surface-muted"
          >
            <Layers className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Mini-apps
            {appsPendientes > 0 ? (
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {appsPendientes}
              </span>
            ) : null}
          </Link>

          <CuponerasModal variant="button" />
        </div>
      </div>

      {/* KPIs compactos en una sola fila */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/90 to-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-blue-700">
            <span>Clases Zoom</span>
            <Video className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-foreground">
            {clasesZoom.length}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 to-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            <span>Presenciales</span>
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-foreground">
            {clasesPresenciales.length}
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 to-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
            <span>Saldo total</span>
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-foreground">
            {formatearHoras(saldoTotal)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            <span>Apps pendientes</span>
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-foreground">
            {appsPendientes}
          </p>
        </div>
      </section>

      {/* Sección dedicada: Enlaces de Zoom y Fechas presenciales */}
      <section className="grid gap-4 md:grid-cols-2">
        <article
          id="links-zoom"
          className="scroll-mt-20 rounded-2xl border border-border/80 bg-surface p-4 shadow-xs sm:p-5"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xs">
              <Video className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Enlaces de Zoom
              </h2>
              <p className="text-[11px] text-muted">
                Tus reuniones virtuales listas para entrar
              </p>
            </div>
          </div>

          {clasesZoom.length === 0 ? (
            <p className="mt-3 rounded-xl bg-surface-muted px-3.5 py-4 text-xs text-muted">
              No tenés clases por Zoom agendadas todavía. Al reservar online, tu enlace
              aparecerá acá.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {clasesZoom.map((clase) => {
                const tieneUrl = Boolean(clase.ubicacion_o_url?.startsWith("https://"));
                return (
                  <li
                    key={clase.clase_id}
                    className="rounded-xl border border-blue-200/70 bg-blue-50/40 p-3 text-xs"
                  >
                    <p className="font-semibold text-foreground">
                      {perfil.rol === "tutor"
                        ? `${clase.alumno_nombre} · ${clase.docente_nombre}`
                        : `Clase con ${clase.docente_nombre}`}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">
                      {formatearFechaHoraUY(clase.inicio_at)} –{" "}
                      {formatearHoraUY(clase.fin_at)} ({clase.duracion_horas} h)
                    </p>
                    {tieneUrl ? (
                      <div className="mt-2 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={clase.ubicacion_o_url!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover"
                          >
                            Abrir en Zoom
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          <CopiarEnlaceButton url={clase.ubicacion_o_url!} />
                          <CancelarClaseButton
                            claseId={clase.clase_id}
                            inicioIso={clase.inicio_at}
                            minutosCorte={clase.minutos_corte}
                            compact
                          />
                        </div>
                        {clase.zoom_meeting_id || clase.zoom_passcode ? (
                          <p className="font-mono text-[11px] text-muted">
                            {clase.zoom_meeting_id
                              ? `ID: ${clase.zoom_meeting_id}`
                              : ""}
                            {clase.zoom_meeting_id && clase.zoom_passcode
                              ? " · "
                              : ""}
                            {clase.zoom_passcode
                              ? `Código: ${clase.zoom_passcode}`
                              : ""}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <div className="mt-2 space-y-2">
                        <p className="text-[11px] text-amber-800">
                          {erroresZoomPorClase.get(clase.clase_id)
                            ? `No se pudo generar el enlace automático todavía (${erroresZoomPorClase.get(clase.clase_id)}).`
                            : "Enlace de Zoom en proceso de generación automática."}
                        </p>
                        <CancelarClaseButton
                          claseId={clase.clase_id}
                          inicioIso={clase.inicio_at}
                          minutosCorte={clase.minutos_corte}
                          compact
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <article
          id="fechas-presenciales"
          className="scroll-mt-20 rounded-2xl border border-border bg-surface p-5"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Fechas presenciales (Casa / Domicilio)
              </h2>
              <p className="text-[11px] text-muted">
                Días y horarios confirmados sin videollamada
              </p>
            </div>
          </div>

          {clasesPresenciales.length === 0 ? (
            <p className="mt-3 rounded-xl bg-surface-muted px-3.5 py-4 text-xs text-muted">
              No tenés fechas presenciales agendadas por ahora.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {clasesPresenciales.map((clase) => {
                const meta = MODALIDAD_META[clase.modalidad];
                const Icon = meta.icono;
                return (
                  <li
                    key={clase.clase_id}
                    className="rounded-xl border border-border bg-surface-muted/40 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">
                          {perfil.rol === "tutor"
                            ? `${clase.alumno_nombre} · ${clase.docente_nombre}`
                            : `Clase con ${clase.docente_nombre}`}
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                          {formatearFechaHoraUY(clase.inicio_at)} –{" "}
                          {formatearHoraUY(clase.fin_at)} ({clase.duracion_horas} h)
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.clase}`}
                      >
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {clase.modalidad === "domicilio" ? "Domicilio" : "En casa"}
                      </span>
                    </div>
                    {clase.ubicacion_o_url ? (
                      <p className="mt-1 text-[11px] text-muted">
                        Lugar:{" "}
                        <strong className="text-foreground">
                          {clase.ubicacion_o_url}
                        </strong>
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <CancelarClaseButton
                        claseId={clase.clase_id}
                        inicioIso={clase.inicio_at}
                        minutosCorte={clase.minutos_corte}
                        compact
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Próximas clases */}
        <section className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Próximas clases</h2>
            </div>
            {proximasClases.length > 0 ? (
              <Link
                href="/portal/agendar"
                className="text-xs font-medium text-accent hover:underline"
              >
                Agendar otra clase
              </Link>
            ) : null}
          </div>

          {proximasClases.length === 0 ? (
            <p className="mt-3 rounded-xl bg-surface-muted px-4 py-4 text-xs text-muted">
              Todavía no tenés clases agendadas. Elegí un horario libre en el{" "}
              <Link href="/portal/agendar" className="font-medium text-accent hover:underline">
                almanaque de disponibilidad
              </Link>{" "}
              para reservar tu próxima clase.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {proximasClases.map((clase) => {
                const meta = MODALIDAD_META[clase.modalidad];
                const Icon = meta.icono;
                const esOnlineConUrl =
                  clase.modalidad === "online" &&
                  clase.ubicacion_o_url?.startsWith("https://");

                return (
                  <li key={clase.clase_id} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-foreground sm:text-sm">
                          {perfil.rol === "tutor"
                            ? `${clase.alumno_nombre} · con ${clase.docente_nombre}`
                            : `Clase con ${clase.docente_nombre}`}
                        </p>
                        <p className="font-mono text-[11px] text-muted">
                          {formatearFechaHoraUY(clase.inicio_at)} –{" "}
                          {formatearHoraUY(clase.fin_at)} ({clase.duracion_horas} h)
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.clase}`}
                      >
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {meta.label}
                      </span>
                    </div>

                    {esOnlineConUrl ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <a
                          href={clase.ubicacion_o_url!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-accent-hover"
                        >
                          Entrar a Zoom
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                        <CopiarEnlaceButton url={clase.ubicacion_o_url!} />
                        <CancelarClaseButton
                          claseId={clase.clase_id}
                          inicioIso={clase.inicio_at}
                          minutosCorte={clase.minutos_corte}
                          compact
                        />
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {clase.modalidad === "online" ? (
                          <span className="text-[11px] text-muted">
                            {erroresZoomPorClase.get(clase.clase_id)
                              ? `No se pudo generar el enlace automático (${erroresZoomPorClase.get(clase.clase_id)}).`
                              : "Enlace de Zoom en proceso."}
                          </span>
                        ) : clase.ubicacion_o_url ? (
                          <span className="text-[11px] text-muted">
                            Lugar:{" "}
                            <strong className="text-foreground">
                              {clase.ubicacion_o_url}
                            </strong>
                          </span>
                        ) : null}
                        <CancelarClaseButton
                          claseId={clase.clase_id}
                          inicioIso={clase.inicio_at}
                          minutosCorte={clase.minutos_corte}
                          compact
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Columna derecha compacta: Saldo + Cuponeras */}
        <div className="space-y-4 lg:col-span-5">
          {listaSaldos.length === 0 ? (
            <article className="rounded-2xl border border-border/80 bg-surface p-5 text-xs text-muted shadow-xs">
              Todavía no hay movimientos de horas cargados para tu cuenta.
            </article>
          ) : (
            listaSaldos.map((item, idx) => {
              const saldo = Number(item.saldo_horas ?? 0);
              const bajo = saldo <= 1;
              const etiqueta =
                perfil.rol === "alumno"
                  ? perfil.nombre_completo || "Tu saldo"
                  : `Alumno vinculado #${idx + 1}`;

              return (
                <article
                  key={item.alumno_id ?? idx}
                  className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2 text-muted">
                    <span className="text-[11px] font-semibold uppercase tracking-wide">
                      {etiqueta}
                    </span>
                    <Wallet className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  </div>

                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <p className="font-mono text-2xl font-bold text-foreground">
                      {formatearHoras(saldo)}
                    </p>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        bajo
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {bajo ? "Saldo bajo (≤ 1 h)" : "Saldo disponible"}
                    </span>
                  </div>

                  {item.ultimo_movimiento_en ? (
                    <p className="mt-1.5 text-[11px] text-muted">
                      Actualizado: {formatearFechaHoraUY(item.ultimo_movimiento_en)}
                    </p>
                  ) : null}
                </article>
              );
            })
          )}

          <CuponerasModal variant="card" />
        </div>
      </div>

      <section className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-surface/70 px-4 py-3 text-xs text-muted">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <p>
          Por privacidad de menores, este portal nunca consulta las tablas internas de{" "}
          <span className="font-mono text-foreground">clases</span> ni{" "}
          <span className="font-mono text-foreground">alumnos</span> directamente.
        </p>
      </section>
    </div>
  );
}
