import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarClock } from "lucide-react";
import {
  necesitaCompletarRegistroAlumno,
  requirePortal,
} from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import {
  anioMesDeFecha,
  esDuracionValida,
  esFechaISO,
  esHoraHHMM,
  hoyMontevideoISO,
  rangoMesISO,
  sumarMeses,
  type DuracionMin,
  type ModalidadClase,
} from "@/lib/almanaque";
import { cargarDatosAgendaPortal, obtenerAhoraMs } from "@/lib/agenda-server";
import { formatearFechaHoraUY, formatearHoraUY } from "@/lib/time";
import { isZoomAppsScriptConfigured } from "@/lib/env";
import { sincronizarReservaConAppsScript } from "@/lib/zoom-apps-script";
import {
  AlmanaqueAgenda,
  type SeleccionInicialAgenda,
} from "@/components/agenda/AlmanaqueAgenda";
import { CancelarClaseButton } from "@/components/portal/CancelarClaseButton";

function parseModalidad(raw: string | undefined): ModalidadClase | undefined {
  if (raw === "online" || raw === "sede" || raw === "domicilio") return raw;
  return undefined;
}

function parseDuracion(
  raw: string | undefined,
  modalidad: ModalidadClase,
): DuracionMin | undefined {
  const n = Number(raw);
  if (esDuracionValida(n, modalidad)) return n;
  return undefined;
}

export default async function PortalAgendarPage({
  searchParams,
}: {
  searchParams: Promise<{
    fecha?: string;
    hora?: string;
    modalidad?: string;
    duracion?: string;
  }>;
}) {
  const perfil = await requirePortal();
  if (necesitaCompletarRegistroAlumno(perfil)) {
    redirect("/portal/completar-perfil");
  }

  const params = await searchParams;
  const ahoraMs = obtenerAhoraMs();
  const hoyISO = hoyMontevideoISO(ahoraMs);
  const actual = anioMesDeFecha(hoyISO);
  const maxMes = sumarMeses(actual.anio, actual.mes, 1);

  let anio = actual.anio;
  let mes = actual.mes;
  let fechaPref: string | undefined;

  if (esFechaISO(params.fecha)) {
    const req = anioMesDeFecha(params.fecha);
    const noAnterior =
      req.anio > actual.anio || (req.anio === actual.anio && req.mes >= actual.mes);
    const noPosterior =
      req.anio < maxMes.anio || (req.anio === maxMes.anio && req.mes <= maxMes.mes);
    if (noAnterior && noPosterior) {
      anio = req.anio;
      mes = req.mes;
      fechaPref = params.fecha;
    }
  }

  const mod = parseModalidad(params.modalidad);
  const initialSelection: SeleccionInicialAgenda = {
    fecha: fechaPref,
    hora: esHoraHHMM(params.hora) ? params.hora : undefined,
    modalidad: mod,
    duracion: parseDuracion(params.duracion, mod ?? "online"),
  };

  const { desde, hasta } = rangoMesISO(anio, mes);
  const supabase = await createClient();

  const [agendaDatos, proximasRes] = await Promise.all([
    cargarDatosAgendaPortal(desde, hasta),
    supabase.rpc("portal_proximas_clases"),
  ]);

  const proximasClases = (proximasRes.data ?? []).slice(0, 4);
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
        if (target) target.ubicacion_o_url = res.joinUrl;
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/portal"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver al inicio del portal
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Agendar clase</h1>
          <p className="mt-1 text-sm text-muted">
            Consultá el almanaque en vivo y reservá tu próximo horario en{" "}
            <span className="font-mono text-xs text-foreground">
              America/Montevideo
            </span>
            .
          </p>
        </div>
      </div>

      <AlmanaqueAgenda
        mode="portal"
        initialData={agendaDatos.disponibilidad}
        initialAnio={anio}
        initialMes={mes}
        initialNowMs={ahoraMs}
        initialSelection={initialSelection}
        portalContext={agendaDatos.contexto}
      />

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Tus próximas clases</h2>
          </div>
          <Link
            href="/portal"
            className="text-xs font-medium text-accent hover:underline"
          >
            Ver todas / cancelar
          </Link>
        </div>

        {proximasClases.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            Aún no tenés clases agendadas. Cuando confirmes una reserva arriba aparecerá acá.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {proximasClases.map((clase) => {
              const tieneZoom =
                clase.modalidad === "online" &&
                Boolean(clase.ubicacion_o_url?.startsWith("https://"));
              return (
                <li
                  key={clase.clase_id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {perfil.rol === "tutor"
                        ? `${clase.alumno_nombre} · ${clase.docente_nombre}`
                        : `Clase con ${clase.docente_nombre}`}
                    </p>
                    <p className="font-mono text-muted">
                      {formatearFechaHoraUY(clase.inicio_at)} –{" "}
                      {formatearHoraUY(clase.fin_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {tieneZoom ? (
                      <a
                        href={clase.ubicacion_o_url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-accent-hover"
                      >
                        Abrir Zoom
                      </a>
                    ) : clase.modalidad === "online" ? (
                      <span className="text-[11px] text-amber-800">
                        Zoom en proceso
                      </span>
                    ) : null}
                    <CancelarClaseButton
                      claseId={clase.clase_id}
                      inicioIso={clase.inicio_at}
                      minutosCorte={clase.minutos_corte}
                      compact
                    />
                    <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                      {clase.modalidad === "online"
                        ? "Zoom"
                        : clase.modalidad === "sede"
                          ? "En casa"
                          : "A domicilio"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
