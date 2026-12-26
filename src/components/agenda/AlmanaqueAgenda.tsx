"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Home,
  Loader2,
  RefreshCw,
  User,
  Video,
} from "lucide-react";
import {
  anioMesDeFecha,
  calcularResumenMes,
  construirGrillaMensual,
  encontrarPrimerDiaDisponible,
  esFechaISO,
  esHoraHHMM,
  etiquetaMesUY,
  formatearDiaLargoUY,
  hoyMontevideoISO,
  rangoMesISO,
  sumarMeses,
  type DisponibilidadPayload,
  type DuracionMin,
  type ModalidadClase,
  type SlotHorario,
} from "@/lib/almanaque";
import type { PortalContextoAgendamiento } from "@/lib/agenda-server";
import { agendarClasePortalAction } from "@/app/portal/actions";
import { formatearHoras } from "@/lib/money";
import { formatearFechaHoraUY, formatearHoraUY } from "@/lib/time";

export interface SeleccionInicialAgenda {
  fecha?: string;
  hora?: string;
  modalidad?: ModalidadClase;
  duracion?: DuracionMin;
}

export interface AlmanaqueAgendaProps {
  mode: "public" | "portal";
  initialData: DisponibilidadPayload;
  initialAnio: number;
  initialMes: number;
  initialNowMs: number;
  initialSelection?: SeleccionInicialAgenda;
  portalContext?: PortalContextoAgendamiento;
  usuarioRol?: "admin" | "docente" | "alumno" | "tutor" | "pendiente" | null;
}

const MODALIDADES: {
  id: ModalidadClase;
  label: string;
  corto: string;
  Icon: typeof Video;
}[] = [
  { id: "online", label: "Online (Zoom / Meet)", corto: "Online", Icon: Video },
  { id: "sede", label: "La Blanqueada", corto: "Sede", Icon: Building2 },
  { id: "domicilio", label: "A domicilio", corto: "Domicilio", Icon: Home },
];

const DURACIONES: { min: DuracionMin; label: string }[] = [
  { min: 60, label: "60 min" },
  { min: 90, label: "90 min" },
  { min: 120, label: "120 min" },
];

const DIAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];

function keyMes(anio: number, mes: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}`;
}

export function AlmanaqueAgenda({
  mode,
  initialData,
  initialAnio,
  initialMes,
  initialNowMs,
  initialSelection,
  portalContext,
  usuarioRol = null,
}: AlmanaqueAgendaProps) {
  const router = useRouter();
  const [ahoraMs, setAhoraMs] = useState(initialNowMs);
  const [anio, setAnio] = useState(initialAnio);
  const [mes, setMes] = useState(initialMes);
  const [cacheMeses, setCacheMeses] = useState<
    Record<string, DisponibilidadPayload>
  >(() => ({
    [keyMes(initialAnio, initialMes)]: initialData,
  }));
  const [contexto, setContexto] = useState<PortalContextoAgendamiento | undefined>(
    portalContext,
  );
  const [cargandoMes, setCargandoMes] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const alumnos = contexto?.alumnos ?? [];
  const [alumnoId, setAlumnoId] = useState<string>(
    alumnos[0]?.alumno_id ?? "",
  );
  const alumnoSeleccionado =
    alumnos.find((a) => a.alumno_id === alumnoId) ?? alumnos[0] ?? null;

  const dataActual = cacheMeses[keyMes(anio, mes)] ?? initialData;
  const docentesDisponibles =
    mode === "portal" && (contexto?.docentes.length ?? 0) > 0
      ? contexto!.docentes
      : dataActual.docentes;

  const [docenteId, setDocenteId] = useState<string>(() => {
    if (docentesDisponibles.length <= 1) return docentesDisponibles[0]?.id ?? "";
    const pref = alumnos[0]?.docente_preferido_id;
    if (pref && docentesDisponibles.some((d) => d.id === pref)) return pref;
    return "";
  });

  const [modalidad, setModalidad] = useState<ModalidadClase>(
    initialSelection?.modalidad ?? "online",
  );
  const [duracionMin, setDuracionMin] = useState<DuracionMin>(
    initialSelection?.duracion ?? 60,
  );

  const hoyISO = useMemo(() => hoyMontevideoISO(ahoraMs), [ahoraMs]);
  const { anio: anioHoy, mes: mesHoy } = useMemo(
    () => anioMesDeFecha(hoyISO),
    [hoyISO],
  );
  const limiteMaxMes = useMemo(() => sumarMeses(anioHoy, mesHoy, 3), [anioHoy, mesHoy]);

  const resumenMes = useMemo(
    () =>
      calcularResumenMes(anio, mes, {
        disponibilidad: dataActual.disponibilidad,
        ocupados: dataActual.ocupados,
        feriados: dataActual.feriados,
        modalidad,
        duracionMin,
        bufferTrasladoMin: dataActual.buffer_traslado_min ?? 30,
        docenteId: docenteId || null,
        misOcupados: mode === "portal" ? contexto?.mis_ocupados ?? [] : [],
        alumnoId: mode === "portal" ? alumnoSeleccionado?.alumno_id ?? null : null,
        ahoraMs,
      }),
    [
      anio,
      mes,
      dataActual,
      modalidad,
      duracionMin,
      docenteId,
      mode,
      contexto,
      alumnoSeleccionado,
      ahoraMs,
    ],
  );

  const [fechaSeleccionada, setFechaSeleccionada] = useState<string | null>(() => {
    const pref =
      initialSelection?.fecha && esFechaISO(initialSelection.fecha)
        ? initialSelection.fecha
        : null;
    return encontrarPrimerDiaDisponible(resumenMes, pref);
  });

  const [horaSeleccionada, setHoraSeleccionada] = useState<string | null>(() => {
    if (initialSelection?.hora && esHoraHHMM(initialSelection.hora)) {
      return initialSelection.hora;
    }
    return null;
  });

  const [feedback, setFeedback] = useState<{
    tipo: "ok" | "error";
    mensaje: string;
    detalle?: string;
  } | null>(null);
  const [isSubmitting, startSubmit] = useTransition();

  const grilla = useMemo(() => construirGrillaMensual(anio, mes), [anio, mes]);

  const fechaActiva =
    fechaSeleccionada && resumenMes[fechaSeleccionada]
      ? fechaSeleccionada
      : encontrarPrimerDiaDisponible(resumenMes);
  const diaActivo = fechaActiva ? resumenMes[fechaActiva] : null;

  const slotActivo: SlotHorario | null = useMemo(() => {
    if (!diaActivo || !horaSeleccionada) return null;
    return (
      diaActivo.slots.find((s) => s.hora === horaSeleccionada && s.disponible) ??
      null
    );
  }, [diaActivo, horaSeleccionada]);

  const puedeIrAtras =
    anio > anioHoy || (anio === anioHoy && mes > mesHoy);
  const puedeIrAdelante =
    anio < limiteMaxMes.anio ||
    (anio === limiteMaxMes.anio && mes < limiteMaxMes.mes);

  const faltaDomicilio =
    mode === "portal" &&
    modalidad === "domicilio" &&
    Boolean(alumnoSeleccionado) &&
    !alumnoSeleccionado!.direccion_validada;

  const saldoBajo =
    mode === "portal" &&
    Boolean(alumnoSeleccionado) &&
    alumnoSeleccionado!.saldo_horas <= 0;

  async function fetchMes(
    targetAnio: number,
    targetMes: number,
    forzar: boolean,
  ): Promise<DisponibilidadPayload | null> {
    const k = keyMes(targetAnio, targetMes);
    if (!forzar && cacheMeses[k]) {
      return cacheMeses[k];
    }

    const { desde, hasta } = rangoMesISO(targetAnio, targetMes);
    setCargandoMes(true);
    setErrorCarga(null);

    try {
      const res = await fetch(
        `/api/disponibilidad?scope=${mode}&desde=${desde}&hasta=${hasta}`,
        { cache: "no-store" },
      );

      if (!res.ok) {
        setErrorCarga("No pudimos actualizar la disponibilidad. Intentá de nuevo.");
        return null;
      }

      const json = (await res.json()) as {
        disponibilidad?: DisponibilidadPayload;
        contexto?: PortalContextoAgendamiento;
      };

      if (json.contexto) {
        setContexto(json.contexto);
      }

      if (json.disponibilidad) {
        setCacheMeses((prev) => ({
          ...prev,
          [k]: json.disponibilidad!,
        }));
        return json.disponibilidad;
      }
      return null;
    } catch {
      setErrorCarga("Error de red al consultar disponibilidad.");
      return null;
    } finally {
      setCargandoMes(false);
    }
  }

  async function navegarMes(targetAnio: number, targetMes: number, forzar = false) {
    setFeedback(null);
    const nuevoAhora = Date.now();
    setAhoraMs(nuevoAhora);
    setAnio(targetAnio);
    setMes(targetMes);
    setHoraSeleccionada(null);

    const payload = await fetchMes(targetAnio, targetMes, forzar);
    if (payload) {
      const nuevoResumen = calcularResumenMes(targetAnio, targetMes, {
        disponibilidad: payload.disponibilidad,
        ocupados: payload.ocupados,
        feriados: payload.feriados,
        modalidad,
        duracionMin,
        bufferTrasladoMin: payload.buffer_traslado_min ?? 30,
        docenteId: docenteId || null,
        misOcupados: mode === "portal" ? contexto?.mis_ocupados ?? [] : [],
        alumnoId: mode === "portal" ? alumnoSeleccionado?.alumno_id ?? null : null,
        ahoraMs: nuevoAhora,
      });
      setFechaSeleccionada((prev) =>
        prev && nuevoResumen[prev] ? prev : encontrarPrimerDiaDisponible(nuevoResumen),
      );
    }
  }

  function handleConfirmarPortal() {
    if (!fechaActiva || !slotActivo || faltaDomicilio) return;

    setFeedback(null);
    const fd = new FormData();
    fd.set("fecha", fechaActiva);
    fd.set("hora", slotActivo.hora);
    fd.set("duracion_min", String(duracionMin));
    fd.set("modalidad", modalidad);

    // Si hay docente explícito elegido se usa; si no, y el slot tiene un único docente libre,
    // también se envía para evitar ambigüedad.
    const docenteElegido =
      docenteId || (slotActivo.docentesLibresIds.length === 1 ? slotActivo.docentesLibresIds[0] : "");
    if (docenteElegido) fd.set("docente_id", docenteElegido);
    if (alumnoSeleccionado?.alumno_id) {
      fd.set("alumno_id", alumnoSeleccionado.alumno_id);
    }

    startSubmit(async () => {
      const res = await agendarClasePortalAction(fd);
      if (!res.ok) {
        setFeedback({
          tipo: "error",
          mensaje: res.error ?? "No se pudo confirmar la reserva.",
        });
        await fetchMes(anio, mes, true);
        setAhoraMs(Date.now());
        return;
      }

      const detalle = res.clase
        ? `${formatearFechaHoraUY(res.clase.inicio_at)} – ${formatearHoraUY(res.clase.fin_at)} (${duracionMin} min · ${MODALIDADES.find((m) => m.id === modalidad)?.corto ?? modalidad})`
        : undefined;

      setFeedback({
        tipo: "ok",
        mensaje: res.message ?? "¡Clase reservada correctamente!",
        detalle,
      });
      setHoraSeleccionada(null);
      setAhoraMs(Date.now());
      await fetchMes(anio, mes, true);
      router.refresh();
    });
  }

  const queryPublica = useMemo(() => {
    const p = new URLSearchParams();
    if (fechaActiva) p.set("fecha", fechaActiva);
    if (slotActivo) p.set("hora", slotActivo.hora);
    p.set("modalidad", modalidad);
    p.set("duracion", String(duracionMin));
    return p.toString();
  }, [fechaActiva, slotActivo, modalidad, duracionMin]);

  const gcal = dataActual.google_calendar;
  const sinHorariosCargados = dataActual.disponibilidad.length === 0;

  return (
    <div className="space-y-4">
      {/* Barra de filtros y contexto */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
            {mode === "portal" && alumnos.length > 1 ? (
              <div className="min-w-[180px] space-y-1.5">
                <label
                  htmlFor="alm-alumno"
                  className="flex items-center gap-1.5 text-xs font-medium text-muted"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  Alumno
                </label>
                <select
                  id="alm-alumno"
                  value={alumnoSeleccionado?.alumno_id ?? ""}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setAlumnoId(nextId);
                    setHoraSeleccionada(null);
                    setFeedback(null);
                    const al = alumnos.find((a) => a.alumno_id === nextId);
                    if (
                      al?.docente_preferido_id &&
                      docentesDisponibles.some((d) => d.id === al.docente_preferido_id)
                    ) {
                      setDocenteId(al.docente_preferido_id);
                    }
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition focus:border-accent"
                >
                  {alumnos.map((a) => (
                    <option key={a.alumno_id} value={a.alumno_id}>
                      {a.nombre_completo} · {formatearHoras(a.saldo_horas)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {docentesDisponibles.length > 1 ? (
              <div className="min-w-[180px] space-y-1.5">
                <label
                  htmlFor="alm-docente"
                  className="block text-xs font-medium text-muted"
                >
                  Docente
                </label>
                <select
                  id="alm-docente"
                  value={docenteId}
                  onChange={(e) => {
                    setDocenteId(e.target.value);
                    setHoraSeleccionada(null);
                    setFeedback(null);
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition focus:border-accent"
                >
                  <option value="">Cualquier docente disponible</option>
                  {docentesDisponibles.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nombre}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {/* Modalidad */}
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
              <span className="block text-xs font-medium text-muted">
                Modalidad
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {MODALIDADES.map(({ id, corto, Icon }) => {
                  const activo = modalidad === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setModalidad(id);
                        setHoraSeleccionada(null);
                        setFeedback(null);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition ${
                        activo
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-surface text-foreground hover:bg-surface-muted"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{corto}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duración */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-muted">
                Duración
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {DURACIONES.map((d) => {
                  const activo = duracionMin === d.min;
                  return (
                    <button
                      key={d.min}
                      type="button"
                      onClick={() => {
                        setDuracionMin(d.min);
                        setHoraSeleccionada(null);
                        setFeedback(null);
                      }}
                      className={`rounded-xl border px-3 py-2 font-mono text-xs font-medium whitespace-nowrap transition ${
                        activo
                          ? "border-accent bg-accent text-white"
                          : "border-border bg-surface text-foreground hover:bg-surface-muted"
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {gcal?.habilitado ? (
            <div className="flex shrink-0 items-center">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  gcal.sincronizado
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    gcal.sincronizado ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                  aria-hidden="true"
                />
                {gcal.sincronizado
                  ? "Google Calendar sincronizado"
                  : "Sincronización externa no disponible"}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {sinHorariosCargados ? (
        <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
          <Calendar className="mx-auto mb-2 h-6 w-6 text-muted/70" aria-hidden="true" />
          Todavía no hay horarios de disponibilidad publicados en el sistema.
          {mode === "portal"
            ? " Consultá con tu docente para que cargue sus franjas horarias."
            : " Volvé en unos minutos o ingresá al portal."}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Columna izquierda: Almanaque mensual */}
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-accent" aria-hidden="true" />
                <h3 className="text-base font-semibold text-foreground">
                  {etiquetaMesUY(anio, mes)}
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const prev = sumarMeses(anio, mes, -1);
                    void navegarMes(prev.anio, prev.mes);
                  }}
                  disabled={!puedeIrAtras || cargandoMes}
                  aria-label="Mes anterior"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void navegarMes(anioHoy, mesHoy)}
                  disabled={cargandoMes}
                  className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-50"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = sumarMeses(anio, mes, 1);
                    void navegarMes(next.anio, next.mes);
                  }}
                  disabled={!puedeIrAdelante || cargandoMes}
                  aria-label="Mes siguiente"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void navegarMes(anio, mes, true)}
                  disabled={cargandoMes}
                  aria-label="Actualizar disponibilidad"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted transition hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${cargandoMes ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {errorCarga ? (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
              >
                {errorCarga}
              </p>
            ) : null}

            {/* Encabezado semanal */}
            <div className="mt-4 grid grid-cols-7 gap-1 text-center">
              {DIAS_SEMANA.map((d) => (
                <div
                  key={d}
                  className="py-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-muted"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Celdas del mes */}
            <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-1.5">
              {grilla.map((celda) => {
                if (!celda.enMes) {
                  return (
                    <div
                      key={celda.fecha}
                      aria-hidden="true"
                      className="min-h-[48px] rounded-xl bg-surface-muted/30 p-1 sm:min-h-[58px]"
                    />
                  );
                }

                const info = resumenMes[celda.fecha];
                const esHoy = celda.fecha === hoyISO;
                const seleccionada = celda.fecha === fechaActiva;
                const tieneLibres = (info?.totalLibres ?? 0) > 0;
                const esFeriado = Boolean(info?.esFeriado);
                const sinClase = !info?.tieneBloqueHorario || info.fueraDeRango;

                return (
                  <button
                    key={celda.fecha}
                    type="button"
                    onClick={() => {
                      setFechaSeleccionada(celda.fecha);
                      setHoraSeleccionada(null);
                      setFeedback(null);
                    }}
                    aria-label={`${formatearDiaLargoUY(celda.fecha)}${
                      esFeriado
                        ? `, feriado ${info?.feriadoNombre ?? ""}`
                        : tieneLibres
                          ? `, ${info?.totalLibres} horarios libres`
                          : ", sin horarios libres"
                    }`}
                    className={`flex min-h-[48px] flex-col items-center justify-between rounded-xl border p-1.5 text-center transition sm:min-h-[58px] ${
                      seleccionada
                        ? "border-accent bg-accent text-white"
                        : esHoy
                          ? "border-foreground bg-surface text-foreground ring-1 ring-foreground"
                          : esFeriado
                            ? "border-amber-200 bg-amber-50/70 text-amber-900"
                            : tieneLibres
                              ? "border-border bg-surface text-foreground hover:border-accent/60 hover:bg-surface-muted/70"
                              : "border-border/60 bg-surface-muted/50 text-muted hover:border-border"
                    }`}
                  >
                    <span
                      className={`font-mono text-xs font-semibold leading-none sm:text-sm ${
                        sinClase && !seleccionada && !esFeriado ? "opacity-55" : ""
                      }`}
                    >
                      {celda.dia}
                    </span>

                    <span className="mt-1 flex items-center justify-center">
                      {esFeriado ? (
                        <span
                          className={`rounded px-1 font-mono text-[9px] font-semibold leading-tight ${
                            seleccionada
                              ? "bg-white/20 text-white"
                              : "bg-amber-200/70 text-amber-900"
                          }`}
                        >
                          Fer.
                        </span>
                      ) : tieneLibres ? (
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-semibold leading-none sm:text-[10px] ${
                            seleccionada
                              ? "bg-white/20 text-white"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              seleccionada ? "bg-white" : "bg-emerald-500"
                            }`}
                            aria-hidden="true"
                          />
                          {info?.totalLibres}
                        </span>
                      ) : info?.tieneBloqueHorario && !info.fueraDeRango ? (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            seleccionada ? "bg-white/50" : "bg-border"
                          }`}
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="h-1.5 w-1.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Leyenda */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Horarios libres
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-border" aria-hidden="true" />
                Completo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-amber-300" aria-hidden="true" />
                Feriado
              </span>
              <span className="font-mono">America/Montevideo</span>
            </div>
          </div>

          {/* Columna derecha: Horarios del día y confirmación */}
          <div className="flex flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Horarios disponibles
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-foreground">
                  {fechaActiva ? formatearDiaLargoUY(fechaActiva) : "Elegí un día"}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 font-mono text-[11px] font-medium text-muted">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {duracionMin} min
              </span>
            </div>

            {modalidad === "domicilio" ? (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                A domicilio reserva automáticamente ±{dataActual.buffer_traslado_min ?? 30} min
                de traslado antes y después de la clase.
              </p>
            ) : null}

            {faltaDomicilio ? (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Este alumno todavía no tiene dirección validada para clases a domicilio.
                  Elegí <strong>Online</strong> o <strong>La Blanqueada</strong>, o pedile
                  a tu docente que valide tu domicilio.
                </span>
              </div>
            ) : null}

            {feedback ? (
              <div
                role={feedback.tipo === "ok" ? "status" : "alert"}
                className={`mt-3 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                  feedback.tipo === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                <div className="flex items-start gap-2">
                  {feedback.tipo === "ok" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                  )}
                  <div>
                    <p className="font-semibold">{feedback.mensaje}</p>
                    {feedback.detalle ? (
                      <p className="mt-0.5 font-mono text-[11px]">{feedback.detalle}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* Grilla de horarios */}
            <div className="mt-4 flex-1">
              {!diaActivo ? null : diaActivo.esFeriado ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 px-4 py-6 text-center text-sm text-amber-900">
                  <p className="font-semibold">Día feriado</p>
                  <p className="mt-1 text-xs">
                    {diaActivo.feriadoNombre
                      ? `${diaActivo.feriadoNombre} · No se dictan clases en esta fecha.`
                      : "No se dictan clases en esta fecha."}
                  </p>
                </div>
              ) : !diaActivo.tieneBloqueHorario ? (
                <div className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
                  Sin horarios habilitados para{" "}
                  <strong className="text-foreground">
                    {MODALIDADES.find((m) => m.id === modalidad)?.corto}
                  </strong>{" "}
                  este día. Probá otra fecha en el almanaque.
                </div>
              ) : diaActivo.fueraDeRango ? (
                <div className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
                  Esta fecha está fuera del rango habilitado para reservas (hasta 90 días hacia adelante).
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
                  {diaActivo.slots.map((slot) => {
                    const seleccionado = slotActivo?.hora === slot.hora;
                    const etiquetaBloqueo =
                      slot.motivo === "alumno_ocupado"
                        ? "Ya tenés clase"
                        : slot.motivo === "pasado"
                          ? "Cerrado"
                          : slot.motivo === "fuera_rango"
                            ? "No habilitado"
                            : "Ocupado";

                    return (
                      <button
                        key={slot.hora}
                        type="button"
                        disabled={!slot.disponible}
                        onClick={() => {
                          setHoraSeleccionada(slot.hora);
                          setFeedback(null);
                        }}
                        title={
                          slot.disponible
                            ? `${slot.hora} (${duracionMin} min)`
                            : etiquetaBloqueo
                        }
                        className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 font-mono text-xs font-semibold transition ${
                          seleccionado
                            ? "border-accent bg-accent text-white"
                            : slot.disponible
                              ? "border-border bg-surface text-foreground hover:border-accent hover:bg-accent/5"
                              : "cursor-not-allowed border-border/60 bg-surface-muted/70 text-muted/70 line-through"
                        }`}
                      >
                        <span>{slot.hora}</span>
                        {!slot.disponible && slot.motivo === "alumno_ocupado" ? (
                          <span className="mt-0.5 font-sans text-[9px] font-medium no-underline">
                            Ya tenés clase
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Resumen y CTA */}
            <div className="mt-5 border-t border-border pt-4">
              {slotActivo && fechaActiva ? (
                <div className="mb-3 space-y-1 rounded-xl bg-surface-muted px-3.5 py-2.5 text-xs">
                  <p className="font-semibold text-foreground">
                    Resumen: {formatearDiaLargoUY(fechaActiva)}
                  </p>
                  <p className="font-mono text-muted">
                    {formatearHoraUY(slotActivo.inicioAt)} –{" "}
                    {formatearHoraUY(slotActivo.finAt)} · {duracionMin} min ·{" "}
                    {MODALIDADES.find((m) => m.id === modalidad)?.label}
                  </p>
                  {mode === "portal" && modalidad === "online" && !contexto?.tiene_url_online_default ? (
                    <p className="text-[11px] text-muted">
                      El docente cargará el enlace de videollamada antes de la clase.
                    </p>
                  ) : null}
                  {saldoBajo ? (
                    <p className="text-[11px] text-amber-800">
                      Tu saldo actual es{" "}
                      <strong>{formatearHoras(alumnoSeleccionado?.saldo_horas ?? 0)}</strong>.
                      Podés reservar igual y acreditar horas luego.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mb-3 text-xs text-muted">
                  Elegí una franja libre para{" "}
                  {mode === "portal" ? "confirmar tu reserva." : "continuar al portal."}
                </p>
              )}

              {mode === "public" ? (
                usuarioRol === "alumno" || usuarioRol === "tutor" ? (
                  <Link
                    href={`/portal/agendar?${queryPublica}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
                  >
                    <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                    {slotActivo ? "Reservar en mi portal" : "Ir a reservar en mi portal"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : usuarioRol === "docente" || usuarioRol === "admin" ? (
                  <Link
                    href="/docente"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition hover:opacity-90"
                  >
                    Gestionar agenda en /docente
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    href={`/login?next=${encodeURIComponent(`/portal/agendar?${queryPublica}`)}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
                  >
                    {slotActivo
                      ? "Ingresar para reservar este horario"
                      : "Ingresar al portal para reservar"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )
              ) : (
                <button
                  type="button"
                  disabled={!slotActivo || isSubmitting || faltaDomicilio}
                  onClick={handleConfirmarPortal}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isSubmitting ? "Confirmando reserva..." : "Confirmar reserva"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
