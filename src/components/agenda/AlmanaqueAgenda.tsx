"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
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
  ExternalLink,
  Home,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  Sunset,
  User,
  Video,
} from "lucide-react";
import {
  MIN_DURACION_POR_MODALIDAD,
  PASO_BLOQUE_MIN,
  TURNOS_META,
  TURNOS_ORDEN,
  anioMesDeFecha,
  calcularBloquesDia,
  calcularCostoClaseUYU,
  calcularDisponibilidadTurnosPorModalidad,
  calcularResumenMesBloques,
  construirGrillaMensual,
  encontrarPrimerDiaConBloques,
  esDomingoFecha,
  esFechaISO,
  esHoraHHMM,
  etiquetaMesUY,
  formatearDiaLargoUY,
  formatearDuracionCorta,
  horaAMinutos,
  hoyMontevideoISO,
  minutosAHora,
  rangoMesISO,
  sumarMeses,
  turnoDeMinutos,
  validarRangoBloques,
  type BloqueHorario30,
  type DisponibilidadPayload,
  type DuracionMin,
  type ModalidadClase,
  type TurnoDia,
} from "@/lib/almanaque";
import type { PortalContextoAgendamiento } from "@/lib/agenda-server";
import {
  agendarClasePortalAction,
  type PortalAgendaState,
} from "@/app/portal/actions";
import { formatearHoras, formatearUYU } from "@/lib/money";
import { formatearFechaHoraUY, formatearHoraUY } from "@/lib/time";
import { CopiarEnlaceButton } from "./CopiarEnlaceButton";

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
  sub: string;
  Icon: typeof Video;
}[] = [
  {
    id: "online",
    label: "Zoom / Online",
    corto: "Zoom",
    sub: "Mín. 1 h",
    Icon: Video,
  },
  {
    id: "sede",
    label: "En mi casa (La Blanqueada)",
    corto: "En casa",
    sub: "Mín. 1 h",
    Icon: Building2,
  },
  {
    id: "domicilio",
    label: "A domicilio",
    corto: "Domicilio",
    sub: "Mín. 2 h · ±30m",
    Icon: Home,
  },
];

const TURNO_ICONO: Record<TurnoDia, typeof Sun> = {
  manana: Sun,
  tarde: Sunset,
  noche: Moon,
};

const QUICK_DURACIONES: number[] = [60, 90, 120, 150, 180, 240];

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

  const hoyISO = useMemo(() => hoyMontevideoISO(ahoraMs), [ahoraMs]);
  const { anio: anioHoy, mes: mesHoy } = useMemo(
    () => anioMesDeFecha(hoyISO),
    [hoyISO],
  );
  const limiteMaxMes = useMemo(
    () => sumarMeses(anioHoy, mesHoy, 1),
    [anioHoy, mesHoy],
  );

  const resumenMes = useMemo(
    () =>
      calcularResumenMesBloques(anio, mes, {
        disponibilidad: dataActual.disponibilidad,
        ocupados: dataActual.ocupados,
        feriados: dataActual.feriados,
        modalidad,
        bufferTrasladoMin: dataActual.buffer_traslado_min ?? 30,
        docenteId: docenteId || null,
        misOcupados: mode === "portal" ? contexto?.mis_ocupados ?? [] : [],
        alumnoId:
          mode === "portal" ? alumnoSeleccionado?.alumno_id ?? null : null,
        ahoraMs,
      }),
    [
      anio,
      mes,
      dataActual,
      modalidad,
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
    return encontrarPrimerDiaConBloques(resumenMes, pref);
  });

  const [inicioHora, setInicioHora] = useState<string | null>(() => {
    if (initialSelection?.hora && esHoraHHMM(initialSelection.hora)) {
      return initialSelection.hora;
    }
    return null;
  });

  const [finHora, setFinHora] = useState<string | null>(() => {
    if (
      initialSelection?.hora &&
      esHoraHHMM(initialSelection.hora) &&
      initialSelection?.duracion &&
      initialSelection.duracion >= 60 &&
      initialSelection.duracion % PASO_BLOQUE_MIN === 0
    ) {
      const finStart =
        horaAMinutos(initialSelection.hora) +
        initialSelection.duracion -
        PASO_BLOQUE_MIN;
      return minutosAHora(finStart);
    }
    return null;
  });

  const [hoverHora, setHoverHora] = useState<string | null>(null);
  const [turnoFiltro, setTurnoFiltro] = useState<TurnoDia | "todos">(() => {
    if (initialSelection?.hora && esHoraHHMM(initialSelection.hora)) {
      return turnoDeMinutos(horaAMinutos(initialSelection.hora));
    }
    const info = fechaSeleccionada ? resumenMes[fechaSeleccionada] : null;
    if (info) {
      if (info.libresPorTurno.manana > 0) return "manana";
      if (info.libresPorTurno.tarde > 0) return "tarde";
      if (info.libresPorTurno.noche > 0) return "noche";
    }
    return "manana";
  });
  const [avisoRango, setAvisoRango] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    tipo: "ok" | "error";
    mensaje: string;
    detalle?: string;
    reserva?: PortalAgendaState["clase"];
  } | null>(null);
  const [isSubmitting, startSubmit] = useTransition();

  const grilla = useMemo(() => construirGrillaMensual(anio, mes), [anio, mes]);

  const fechaActiva =
    fechaSeleccionada && resumenMes[fechaSeleccionada]
      ? fechaSeleccionada
      : encontrarPrimerDiaConBloques(resumenMes);
  const diaActivo = fechaActiva ? resumenMes[fechaActiva] : null;

  // Disponibilidad comparada por turno (Mañana / Tarde / Noche) para las 3 modalidades
  const disponibilidadTurnos = useMemo(() => {
    if (!fechaActiva) return null;
    return calcularDisponibilidadTurnosPorModalidad({
      fecha: fechaActiva,
      disponibilidad: dataActual.disponibilidad,
      ocupados: dataActual.ocupados,
      feriados: dataActual.feriados,
      bufferTrasladoMin: dataActual.buffer_traslado_min ?? 30,
      docenteId: docenteId || null,
      misOcupados: mode === "portal" ? contexto?.mis_ocupados ?? [] : [],
      alumnoId:
        mode === "portal" ? alumnoSeleccionado?.alumno_id ?? null : null,
      ahoraMs,
    });
  }, [
    fechaActiva,
    dataActual,
    docenteId,
    mode,
    contexto,
    alumnoSeleccionado,
    ahoraMs,
  ]);

  const bufferMin = dataActual.buffer_traslado_min ?? 30;

  const rangoValidado = useMemo(() => {
    if (!diaActivo || !inicioHora || !finHora) return null;
    return validarRangoBloques(diaActivo, inicioHora, finHora, modalidad, bufferMin);
  }, [diaActivo, inicioHora, finHora, modalidad, bufferMin]);

  const rangoActivo = rangoValidado?.ok ? rangoValidado : null;

  // Previsualización al pasar el cursor tras elegir inicio
  const rangoPreview = useMemo(() => {
    if (!diaActivo || !inicioHora || finHora || !hoverHora) return null;
    const res = validarRangoBloques(diaActivo, inicioHora, hoverHora, modalidad, bufferMin);
    return res.ok ? new Set(res.bloquesSeleccionados) : null;
  }, [diaActivo, inicioHora, finHora, hoverHora, modalidad, bufferMin]);

  const seleccionadosSet = useMemo(() => {
    if (rangoActivo) return new Set(rangoActivo.bloquesSeleccionados);
    if (inicioHora) return new Set([inicioHora]);
    return new Set<string>();
  }, [rangoActivo, inicioHora]);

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

  const minDuracionMod = MIN_DURACION_POR_MODALIDAD[modalidad];

  function limpiarSeleccion() {
    setInicioHora(null);
    setFinHora(null);
    setHoverHora(null);
    setAvisoRango(null);
  }

  function seleccionarPrimerTurnoConLugar(
    fecha: string,
    payload: DisponibilidadPayload,
    mod: ModalidadClase,
    nowVal: number,
  ) {
    const info = calcularBloquesDia({
      fecha,
      disponibilidad: payload.disponibilidad,
      ocupados: payload.ocupados,
      feriados: payload.feriados,
      modalidad: mod,
      bufferTrasladoMin: payload.buffer_traslado_min ?? 30,
      docenteId: docenteId || null,
      misOcupados: mode === "portal" ? contexto?.mis_ocupados ?? [] : [],
      alumnoId:
        mode === "portal" ? alumnoSeleccionado?.alumno_id ?? null : null,
      ahoraMs: nowVal,
    });
    if (info.libresPorTurno.manana > 0) setTurnoFiltro("manana");
    else if (info.libresPorTurno.tarde > 0) setTurnoFiltro("tarde");
    else if (info.libresPorTurno.noche > 0) setTurnoFiltro("noche");
  }

  function handleClickBloque(bloque: BloqueHorario30) {
    if (!bloque.disponible || !diaActivo) return;
    setFeedback(null);
    setAvisoRango(null);

    // 1. Si no hay inicio o ya hay un rango completo -> arrancar nueva selección
    if (!inicioHora || finHora) {
      setInicioHora(bloque.hora);
      setFinHora(null);
      setHoverHora(null);
      return;
    }

    // 2. Si tocó el mismo bloque de inicio -> limpiar
    if (bloque.hora === inicioHora) {
      limpiarSeleccion();
      return;
    }

    // 3. Intentar cerrar rango [inicioHora, bloque.hora] rellenando bloques internos
    const res = validarRangoBloques(
      diaActivo,
      inicioHora,
      bloque.hora,
      modalidad,
      bufferMin,
    );

    if (res.ok) {
      setInicioHora(res.inicioHora);
      setFinHora(res.finHora);
      setHoverHora(null);
      return;
    }

    // Si el error es por duración mínima/máxima, mantenemos inicioHora y mostramos aviso claro
    if (
      res.duracionMin < minDuracionMod ||
      res.duracionMin > 240
    ) {
      setAvisoRango(res.error ?? "Elegí un rango válido.");
      return;
    }

    // Si había un bloque ocupado en el medio, reiniciamos desde el bloque recién tocado
    setInicioHora(bloque.hora);
    setFinHora(null);
    setAvisoRango(
      "Había un bloque no disponible en el medio; empezamos una nueva selección desde " +
        bloque.hora +
        ".",
    );
  }

  function handleQuickDuracion(durMin: number) {
    if (!diaActivo || !inicioHora) return;
    const finStartMin = horaAMinutos(inicioHora) + durMin - PASO_BLOQUE_MIN;
    const finH = minutosAHora(finStartMin);
    const res = validarRangoBloques(diaActivo, inicioHora, finH, modalidad, bufferMin);
    if (res.ok) {
      setFinHora(res.finHora);
      setAvisoRango(null);
      setFeedback(null);
    } else {
      setAvisoRango(res.error ?? "No hay bloques contiguos suficientes.");
    }
  }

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

  useEffect(() => {
    function handleAgendaCambiada() {
      const { desde, hasta } = rangoMesISO(anio, mes);
      void fetch(`/api/disponibilidad?scope=${mode}&desde=${desde}&hasta=${hasta}`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            json: {
              disponibilidad?: DisponibilidadPayload;
              contexto?: PortalContextoAgendamiento;
            } | null,
          ) => {
            if (!json) return;
            if (json.contexto) setContexto(json.contexto);
            if (json.disponibilidad) {
              setCacheMeses((prev) => ({
                ...prev,
                [keyMes(anio, mes)]: json.disponibilidad!,
              }));
            }
          },
        )
        .catch(() => {});
    }

    window.addEventListener("particular:agenda-cambiada", handleAgendaCambiada);
    return () => {
      window.removeEventListener("particular:agenda-cambiada", handleAgendaCambiada);
    };
  }, [anio, mes, mode]);

  async function navegarMes(targetAnio: number, targetMes: number, forzar = false) {
    setFeedback(null);
    limpiarSeleccion();
    const nuevoAhora = Date.now();
    setAhoraMs(nuevoAhora);
    setAnio(targetAnio);
    setMes(targetMes);

    const payload = await fetchMes(targetAnio, targetMes, forzar);
    if (payload) {
      const nuevoResumen = calcularResumenMesBloques(targetAnio, targetMes, {
        disponibilidad: payload.disponibilidad,
        ocupados: payload.ocupados,
        feriados: payload.feriados,
        modalidad,
        bufferTrasladoMin: payload.buffer_traslado_min ?? 30,
        docenteId: docenteId || null,
        misOcupados: mode === "portal" ? contexto?.mis_ocupados ?? [] : [],
        alumnoId:
          mode === "portal" ? alumnoSeleccionado?.alumno_id ?? null : null,
        ahoraMs: nuevoAhora,
      });
      const proximaFecha =
        fechaSeleccionada && nuevoResumen[fechaSeleccionada]
          ? fechaSeleccionada
          : encontrarPrimerDiaConBloques(nuevoResumen);
      setFechaSeleccionada(proximaFecha);
      if (proximaFecha) {
        seleccionarPrimerTurnoConLugar(proximaFecha, payload, modalidad, nuevoAhora);
      }
    }
  }

  function handleConfirmarPortal() {
    if (!fechaActiva || !rangoActivo || faltaDomicilio) return;

    setFeedback(null);
    const fd = new FormData();
    fd.set("fecha", fechaActiva);
    fd.set("hora", rangoActivo.inicioHora);
    fd.set("duracion_min", String(rangoActivo.duracionMin));
    fd.set("modalidad", modalidad);

    const docenteElegido =
      docenteId ||
      (rangoActivo.docentesComunesIds.length === 1
        ? rangoActivo.docentesComunesIds[0]
        : "");
    if (docenteElegido) fd.set("docente_id", docenteElegido);
    if (alumnoSeleccionado?.alumno_id) {
      fd.set("alumno_id", alumnoSeleccionado.alumno_id);
    }

    startSubmit(async () => {
      const res = await agendarClasePortalAction(fd);
      if (!res.ok) {
        limpiarSeleccion();
        setFeedback({
          tipo: "error",
          mensaje: res.error ?? "No se pudo confirmar la reserva.",
        });
        await fetchMes(anio, mes, true);
        setAhoraMs(Date.now());
        return;
      }

      const detalle = res.clase
        ? `${formatearFechaHoraUY(res.clase.inicio_at)} – ${formatearHoraUY(res.clase.fin_at)} (${formatearDuracionCorta(rangoActivo.duracionMin)} · ${MODALIDADES.find((m) => m.id === modalidad)?.corto ?? modalidad})`
        : undefined;

      setFeedback({
        tipo: "ok",
        mensaje: res.message ?? "¡Clase reservada correctamente!",
        detalle,
        reserva: res.clase,
      });
      limpiarSeleccion();
      setAhoraMs(Date.now());
      await fetchMes(anio, mes, true);
      router.refresh();
    });
  }

  const queryPublica = useMemo(() => {
    const p = new URLSearchParams();
    if (fechaActiva) p.set("fecha", fechaActiva);
    if (rangoActivo) {
      p.set("hora", rangoActivo.inicioHora);
      p.set("duracion", String(rangoActivo.duracionMin));
    } else if (inicioHora) {
      p.set("hora", inicioHora);
    }
    p.set("modalidad", modalidad);
    return p.toString();
  }, [fechaActiva, rangoActivo, inicioHora, modalidad]);

  const gcal = dataActual.google_calendar;
  const sinHorariosCargados = dataActual.disponibilidad.length === 0;

  const turnosVisibles: TurnoDia[] =
    turnoFiltro === "todos" ? TURNOS_ORDEN : [turnoFiltro];

  const bloquesPorTurno = useMemo(() => {
    const map: Record<TurnoDia, BloqueHorario30[]> = {
      manana: [],
      tarde: [],
      noche: [],
    };
    if (!diaActivo) return map;
    for (const b of diaActivo.bloques) {
      map[b.turno].push(b);
    }
    return map;
  }, [diaActivo]);

  function renderChipBloque(bloque: BloqueHorario30) {
    const esInicio =
      rangoActivo
        ? bloque.hora === rangoActivo.inicioHora
        : inicioHora === bloque.hora;
    const esFin = rangoActivo ? bloque.hora === rangoActivo.finHora : false;
    const estaSeleccionado = seleccionadosSet.has(bloque.hora);
    const esInterno = estaSeleccionado && !esInicio && !esFin;
    const enPreview = !rangoActivo && Boolean(rangoPreview?.has(bloque.hora));

    const etiquetaBloqueo =
      bloque.motivo === "alumno_ocupado"
        ? "Tu clase"
        : bloque.motivo === "traslado"
          ? "Traslado"
          : bloque.motivo === "insuficiente"
            ? modalidad === "domicilio"
              ? "< 2 h"
              : "< 1 h"
            : bloque.motivo === "pasado"
              ? "Cerrado"
              : bloque.motivo === "fuera_rango"
                ? "Fuera"
                : "Ocupado";

    const esperandoInicio = !inicioHora || Boolean(finHora);
    const puedeIniciar =
      bloque.disponible &&
      diaActivo !== null &&
      validarRangoBloques(
        diaActivo,
        bloque.hora,
        minutosAHora(bloque.minutosInicio + minDuracionMod - PASO_BLOQUE_MIN),
        modalidad,
        bufferMin,
      ).ok;
    const habilitadoClick = bloque.disponible && (!esperandoInicio || puedeIniciar);

    return (
      <button
        key={bloque.hora}
        type="button"
        disabled={!habilitadoClick}
        onClick={() => handleClickBloque(bloque)}
        onMouseEnter={() => {
          if (inicioHora && !finHora && bloque.disponible) {
            setHoverHora(bloque.hora);
          }
        }}
        onMouseLeave={() => {
          if (hoverHora) setHoverHora(null);
        }}
        title={
          habilitadoClick
            ? `${bloque.hora} – ${bloque.horaFin}`
            : !bloque.disponible
              ? `${bloque.hora} (${etiquetaBloqueo})`
              : `${bloque.hora} (no alcanza para el mínimo de ${formatearDuracionCorta(minDuracionMod)})`
        }
        className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 font-mono text-xs font-semibold transition ${
          esInicio || esFin
            ? "border-accent bg-accent text-white shadow-xs"
            : esInterno
              ? "border-accent bg-accent/15 text-accent"
              : enPreview
                ? "border-accent/60 bg-accent/10 text-accent"
                : habilitadoClick
                  ? "border-border bg-surface text-foreground hover:border-accent hover:bg-accent/5"
                  : bloque.motivo === "traslado"
                    ? "cursor-not-allowed border-amber-200 bg-amber-50/60 text-amber-800/80"
                    : "cursor-not-allowed border-border/60 bg-surface-muted/70 text-muted/70 line-through"
        }`}
      >
        <span>{bloque.hora}</span>
        {esInicio && rangoActivo ? (
          <span className="font-sans text-[9px] font-medium leading-none opacity-90">
            Inicio
          </span>
        ) : esFin && rangoActivo ? (
          <span className="font-sans text-[9px] font-medium leading-none opacity-90">
            Fin ({bloque.horaFin})
          </span>
        ) : esInterno ? (
          <span className="font-sans text-[9px] font-medium leading-none">
            •
          </span>
        ) : !bloque.disponible &&
          (bloque.motivo === "traslado" ||
            bloque.motivo === "alumno_ocupado" ||
            bloque.motivo === "insuficiente") ? (
          <span className="font-sans text-[9px] font-medium leading-none no-underline">
            {etiquetaBloqueo}
          </span>
        ) : null}
      </button>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra superior opcional (alumno, docente, sync Google Calendar) */}
      {(mode === "portal" && alumnos.length > 1) ||
      docentesDisponibles.length > 1 ||
      gcal?.habilitado ? (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3">
              {mode === "portal" && alumnos.length > 1 ? (
                <div className="min-w-[200px] space-y-1">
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
                      limpiarSeleccion();
                      setFeedback(null);
                      const al = alumnos.find((a) => a.alumno_id === nextId);
                      if (
                        al?.docente_preferido_id &&
                        docentesDisponibles.some(
                          (d) => d.id === al.docente_preferido_id,
                        )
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
                <div className="min-w-[190px] space-y-1">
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
                      limpiarSeleccion();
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
            </div>

            {gcal?.habilitado ? (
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
            ) : null}
          </div>
        </div>
      ) : null}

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
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-6">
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
                const esPasado = celda.fecha < hoyISO;
                const seleccionada = !esPasado && celda.fecha === fechaActiva;
                const cantBloques = esPasado ? 0 : (info?.totalBloquesLibres ?? 0);
                const tieneLibres = cantBloques > 0;
                const esFeriado = Boolean(info?.esFeriado);
                const sinClase = esPasado || !info?.tieneBloqueHorario || info.fueraDeRango;

                return (
                  <button
                    key={celda.fecha}
                    type="button"
                    disabled={esPasado}
                    onClick={() => {
                      if (esPasado) return;
                      const nextMod =
                        esDomingoFecha(celda.fecha) && modalidad === "sede"
                          ? "online"
                          : modalidad;
                      if (nextMod !== modalidad) setModalidad(nextMod);
                      setFechaSeleccionada(celda.fecha);
                      limpiarSeleccion();
                      setFeedback(null);
                      seleccionarPrimerTurnoConLugar(
                        celda.fecha,
                        dataActual,
                        nextMod,
                        ahoraMs,
                      );
                    }}
                    aria-label={`${formatearDiaLargoUY(celda.fecha)}${
                      esPasado
                        ? ", día pasado"
                        : esFeriado
                          ? `, feriado ${info?.feriadoNombre ?? ""}`
                          : tieneLibres
                            ? `, ${cantBloques} bloques de 30 min libres`
                            : ", sin horarios libres"
                    }`}
                    className={`flex min-h-[48px] flex-col items-center justify-between rounded-xl border p-1.5 text-center transition sm:min-h-[58px] ${
                      esPasado
                        ? "cursor-not-allowed border-border/40 bg-surface-muted/30 text-muted/45 opacity-55"
                        : seleccionada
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
                      {esPasado ? (
                        <span className="h-1.5 w-1.5" aria-hidden="true" />
                      ) : esFeriado ? (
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
                          {cantBloques}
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
                Bloques de 30m libres ({MODALIDADES.find((m) => m.id === modalidad)?.corto})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-amber-300" aria-hidden="true" />
                Feriado / Traslado
              </span>
              <span className="font-mono">America/Montevideo</span>
            </div>
          </div>

          {/* Columna derecha: 1) Turno -> 2) Modalidad -> 3) Bloques de 30 min -> 4) Resumen */}
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Elegí turno, modalidad y bloques
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-foreground">
                  {fechaActiva ? formatearDiaLargoUY(fechaActiva) : "Elegí un día"}
                </h3>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 font-mono text-[11px] font-medium text-muted">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Bloques 30 min
              </span>
            </div>

            {/* PASO 1: Turnos del día (Mañana / Tarde / Noche / Todo) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  1 · Turno
                </span>
                <button
                  type="button"
                  onClick={() => setTurnoFiltro(turnoFiltro === "todos" ? "manana" : "todos")}
                  className="text-[11px] font-medium text-accent hover:underline"
                >
                  {turnoFiltro === "todos" ? "Ver por turno" : "Ver todo el día"}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {TURNOS_ORDEN.map((t) => {
                  const meta = TURNOS_META[t];
                  const Icon = TURNO_ICONO[t];
                  const activo = turnoFiltro === t;
                  const resumenTurno = disponibilidadTurnos?.porTurno[t];
                  const hayZoom = (resumenTurno?.online ?? 0) > 0;
                  const haySede = (resumenTurno?.sede ?? 0) > 0;
                  const hayDom = (resumenTurno?.domicilio ?? 0) > 0;
                  const hayAlgo = hayZoom || haySede || hayDom;

                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTurnoFiltro(t)}
                      className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                        activo
                          ? "border-foreground bg-foreground text-background"
                          : hayAlgo
                            ? "border-border bg-surface text-foreground hover:border-accent/50 hover:bg-surface-muted/50"
                            : "border-border/60 bg-surface-muted/40 text-muted"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold">
                          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {meta.label}
                        </span>
                      </div>
                      <span
                        className={`mt-0.5 font-mono text-[10px] ${
                          activo ? "text-background/80" : "text-muted"
                        }`}
                      >
                        {meta.rangoLabel}
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {hayAlgo ? (
                          <>
                            {hayZoom ? (
                              <span
                                className={`rounded px-1 py-0.5 text-[9px] font-medium leading-none ${
                                  activo
                                    ? "bg-white/20 text-white"
                                    : "bg-blue-50 text-blue-700"
                                }`}
                              >
                                Zoom
                              </span>
                            ) : null}
                            {haySede ? (
                              <span
                                className={`rounded px-1 py-0.5 text-[9px] font-medium leading-none ${
                                  activo
                                    ? "bg-white/20 text-white"
                                    : "bg-emerald-50 text-emerald-700"
                                }`}
                              >
                                Casa
                              </span>
                            ) : null}
                            {hayDom ? (
                              <span
                                className={`rounded px-1 py-0.5 text-[9px] font-medium leading-none ${
                                  activo
                                    ? "bg-white/20 text-white"
                                    : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                Dom.
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span
                            className={`text-[9px] ${
                              activo ? "text-background/70" : "text-muted/80"
                            }`}
                          >
                            Sin turnos
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PASO 2: Modalidad disponible */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
                2 · Modalidad disponible
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {MODALIDADES.map(({ id, corto, sub, Icon }) => {
                  const activo = modalidad === id;
                  const countEnTurno =
                    turnoFiltro === "todos"
                      ? disponibilidadTurnos?.totalPorModalidad[id] ?? 0
                      : disponibilidadTurnos?.porTurno[turnoFiltro][id] ?? 0;
                  const esDomingo = fechaActiva ? esDomingoFecha(fechaActiva) : false;
                  const noDisponibleDomingo = esDomingo && id === "sede";
                  const tarifa = fechaActiva
                    ? calcularCostoClaseUYU(fechaActiva, id, 60).tarifaHoraFinal
                    : calcularCostoClaseUYU("2027-01-04", id, 60).tarifaHoraFinal;

                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={noDisponibleDomingo}
                      onClick={() => {
                        setModalidad(id);
                        limpiarSeleccion();
                        setFeedback(null);
                      }}
                      className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                        noDisponibleDomingo
                          ? "cursor-not-allowed border-border/50 bg-surface-muted/40 text-muted opacity-55"
                          : activo
                            ? "border-accent bg-accent/5 text-foreground ring-1 ring-accent"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted/60"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            activo ? "text-accent" : "text-muted"
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none ${
                            countEnTurno > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-surface-muted text-muted"
                          }`}
                        >
                          {noDisponibleDomingo ? "No" : countEnTurno}
                        </span>
                      </div>
                      <span className="mt-1.5 text-xs font-semibold leading-tight whitespace-nowrap">
                        {corto}
                      </span>
                      <span className="mt-0.5 text-[10px] leading-tight text-muted">
                        {noDisponibleDomingo
                          ? "No disp. domingo"
                          : `${formatearUYU(tarifa)}/h · ${sub}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {fechaActiva && esDomingoFecha(fechaActiva) ? (
              <p className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs text-blue-900">
                <strong>Domingo:</strong> habilitado únicamente por{" "}
                <strong>Zoom ({formatearUYU(750)}/h)</strong> o{" "}
                <strong>A domicilio ({formatearUYU(1125)}/h)</strong> (no en casa).{" "}
                <strong>El costo tiene un recargo del +50%</strong> sobre la tarifa habitual.
              </p>
            ) : null}

            {modalidad === "domicilio" ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                <strong>A domicilio:</strong> mínimo obligatorio{" "}
                <strong>2 horas</strong> (4 bloques de 30 min) y{" "}
                <strong>±{bufferMin} min libres</strong> antes y después para traslado.
              </p>
            ) : null}

            {faltaDomicilio ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Este alumno todavía no tiene dirección validada para clases a domicilio.
                  Elegí <strong>Zoom</strong> o <strong>En casa</strong>, o pedile a tu docente
                  que valide tu domicilio.
                </span>
              </div>
            ) : null}

            {feedback ? (
              <div
                role={feedback.tipo === "ok" ? "status" : "alert"}
                className={`rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                  feedback.tipo === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                <div className="flex items-start gap-2">
                  {feedback.tipo === "ok" ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="font-semibold">{feedback.mensaje}</p>
                      {feedback.detalle ? (
                        <p className="mt-0.5 font-mono text-[11px]">{feedback.detalle}</p>
                      ) : null}
                    </div>

                    {feedback.tipo === "ok" && feedback.reserva ? (
                      feedback.reserva.modalidad === "online" ? (
                        feedback.reserva.ubicacion_o_url?.startsWith("https://") ? (
                          <div className="space-y-1.5 rounded-lg border border-blue-200 bg-surface p-2.5 text-foreground">
                            <p className="text-[11px] font-semibold text-blue-800">
                              Tu enlace de Zoom
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={feedback.reserva.ubicacion_o_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover"
                              >
                                Abrir en Zoom
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                              <CopiarEnlaceButton url={feedback.reserva.ubicacion_o_url} />
                            </div>
                            <p className="truncate font-mono text-[10px] text-muted">
                              {feedback.reserva.ubicacion_o_url}
                            </p>
                            {feedback.reserva.zoom_meeting_id ||
                            feedback.reserva.zoom_passcode ? (
                              <p className="font-mono text-[10px] text-muted">
                                {feedback.reserva.zoom_meeting_id
                                  ? `ID: ${feedback.reserva.zoom_meeting_id}`
                                  : ""}
                                {feedback.reserva.zoom_meeting_id &&
                                feedback.reserva.zoom_passcode
                                  ? " · "
                                  : ""}
                                {feedback.reserva.zoom_passcode
                                  ? `Código: ${feedback.reserva.zoom_passcode}`
                                  : ""}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <p className="rounded-lg border border-emerald-200/80 bg-surface/80 px-2.5 py-1.5 text-[11px] text-muted">
                            El enlace de Zoom quedará disponible en la sección{" "}
                            <strong className="text-foreground">Enlaces de Zoom</strong>{" "}
                            antes de la clase.
                          </p>
                        )
                      ) : (
                        <div className="rounded-lg border border-emerald-200 bg-surface p-2.5 text-foreground">
                          <p className="text-[11px] font-semibold text-emerald-800">
                            Fecha confirmada
                          </p>
                          <p className="mt-0.5 font-mono text-[11px]">
                            {formatearFechaHoraUY(feedback.reserva.inicio_at)} –{" "}
                            {formatearHoraUY(feedback.reserva.fin_at)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {feedback.reserva.modalidad === "domicilio"
                              ? "En tu domicilio registrado"
                              : "En casa · La Blanqueada, Montevideo"}
                          </p>
                        </div>
                      )
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* PASO 3: Grilla de bloques de 30 min (inicio -> fin selecciona internos) */}
            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  3 · Bloques de 30 min (inicio → fin)
                </span>
                {inicioHora ? (
                  <button
                    type="button"
                    onClick={limpiarSeleccion}
                    className="text-[11px] font-medium text-muted underline hover:text-foreground"
                  >
                    Limpiar selección
                  </button>
                ) : null}
              </div>

              {inicioHora && !rangoActivo ? (
                <div className="space-y-2 rounded-xl border border-accent/30 bg-accent/5 p-2.5 text-xs text-foreground">
                  <p>
                    Inicio: <strong className="font-mono">{inicioHora}</strong> · Tocá el{" "}
                    <strong>último bloque de 30 min</strong> (se marcan solos los internos)
                    {modalidad === "domicilio"
                      ? ` — mín. 2 h (desde ${minutosAHora(horaAMinutos(inicioHora) + 90)})`
                      : ` — mín. 1 h (desde ${minutosAHora(horaAMinutos(inicioHora) + 30)})`}
                    :
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_DURACIONES.filter((d) => d >= minDuracionMod).map((dur) => {
                      const finStart = horaAMinutos(inicioHora) + dur - PASO_BLOQUE_MIN;
                      const ok =
                        diaActivo !== null &&
                        validarRangoBloques(
                          diaActivo,
                          inicioHora,
                          minutosAHora(finStart),
                          modalidad,
                          bufferMin,
                        ).ok;
                      return (
                        <button
                          key={dur}
                          type="button"
                          disabled={!ok}
                          onClick={() => handleQuickDuracion(dur)}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-foreground transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {formatearDuracionCorta(dur)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {avisoRango ? (
                <p
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                >
                  {avisoRango}
                </p>
              ) : null}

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
                <div className="rounded-xl bg-surface-muted px-4 py-6 text-center text-xs text-muted">
                  Sin horarios habilitados para{" "}
                  <strong className="text-foreground">
                    {MODALIDADES.find((m) => m.id === modalidad)?.label}
                  </strong>{" "}
                  este día. Probá otra modalidad o elegí otra fecha.
                </div>
              ) : diaActivo.fueraDeRango ? (
                <div className="rounded-xl bg-surface-muted px-4 py-6 text-center text-xs text-muted">
                  Esta fecha está fuera del rango habilitado para reservas (mes actual y el siguiente).
                </div>
              ) : (
                <div className="space-y-3">
                  {turnosVisibles.map((t) => {
                    const lista = bloquesPorTurno[t];
                    const meta = TURNOS_META[t];
                    const Icon = TURNO_ICONO[t];

                    return (
                      <div key={t} className="space-y-1.5">
                        {turnoFiltro === "todos" ? (
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <Icon className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                            {meta.label}
                            <span className="font-mono text-[11px] font-normal text-muted">
                              ({meta.rangoLabel})
                            </span>
                          </p>
                        ) : null}

                        {lista.length === 0 ? (
                          <p className="rounded-xl bg-surface-muted/70 px-3 py-4 text-center text-xs text-muted">
                            No hay horarios de{" "}
                            <strong className="text-foreground">
                              {MODALIDADES.find((m) => m.id === modalidad)?.corto}
                            </strong>{" "}
                            en el turno {meta.label.toLowerCase()} ({meta.rangoLabel}).
                            {(disponibilidadTurnos?.totalPorModalidad[modalidad] ?? 0) > 0
                              ? " Probá otro turno arriba."
                              : ""}
                          </p>
                        ) : (
                          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4">
                            {lista.map(renderChipBloque)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* PASO 4: Resumen y Confirmación */}
            <div className="border-t border-border pt-4">
              {rangoActivo && fechaActiva ? (() => {
                const costo = calcularCostoClaseUYU(
                  fechaActiva,
                  modalidad,
                  rangoActivo.duracionMin,
                );
                return (
                <div className="mb-3 space-y-1.5 rounded-xl bg-surface-muted px-3.5 py-2.5 text-xs">
                  <p className="font-semibold text-foreground">
                    Resumen: {formatearDiaLargoUY(fechaActiva)}
                  </p>
                  <p className="font-mono text-foreground">
                    {rangoActivo.inicioHora} – {rangoActivo.horaTermino} ·{" "}
                    {formatearDuracionCorta(rangoActivo.duracionMin)} (
                    {rangoActivo.bloquesSeleccionados.length} bloques de 30 min)
                  </p>
                  <p className="text-[11px] text-muted">
                    {MODALIDADES.find((m) => m.id === modalidad)?.label}
                    {rangoActivo.bloquesSeleccionados.length <= 8
                      ? ` · Bloques: ${rangoActivo.bloquesSeleccionados.join(", ")}`
                      : ""}
                  </p>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border/70 pt-1.5">
                    <span className="text-[11px] text-muted">
                      Tarifa: {formatearUYU(costo.tarifaHoraFinal)}/h
                      {costo.esDomingo ? " (+50% domingo)" : ""}
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      Total: {formatearUYU(costo.totalUYU)}{" "}
                      <span className="font-sans text-[10px] font-normal text-muted">
                        (sin pago en línea)
                      </span>
                    </span>
                  </div>
                  {modalidad === "domicilio" ? (
                    <p className="font-mono text-[11px] text-amber-800">
                      Margen traslado reservado:{" "}
                      {formatearHoraUY(rangoActivo.bloqueInicioAt)} –{" "}
                      {formatearHoraUY(rangoActivo.bloqueFinAt)} (±{bufferMin} min)
                    </p>
                  ) : null}
                  {mode === "portal" &&
                  modalidad === "online" &&
                  !contexto?.tiene_url_online_default ? (
                    <p className="text-[11px] text-muted">
                      El enlace de Zoom se generará automáticamente al confirmar.
                    </p>
                  ) : null}
                  {saldoBajo ? (
                    <p className="text-[11px] text-amber-800">
                      Tu saldo actual es{" "}
                      <strong>
                        {formatearHoras(alumnoSeleccionado?.saldo_horas ?? 0)}
                      </strong>
                      . Podés reservar igual y coordinar el pago luego.
                    </p>
                  ) : null}
                </div>
                );
              })() : (
                <p className="mb-3 text-xs text-muted">
                  Elegí el bloque de inicio y el último bloque de 30 min (por ej.{" "}
                  <span className="font-mono text-foreground">18:00</span> y{" "}
                  <span className="font-mono text-foreground">19:30</span> = 2 h).
                </p>
              )}

              {mode === "public" ? (
                usuarioRol === "alumno" || usuarioRol === "tutor" ? (
                  <Link
                    href={`/portal/agendar?${queryPublica}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
                  >
                    <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                    {rangoActivo
                      ? `Reservar ${rangoActivo.inicioHora}–${rangoActivo.horaTermino} en mi portal`
                      : "Ir a reservar en mi portal"}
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
                    {rangoActivo
                      ? `Ingresar para reservar (${rangoActivo.inicioHora}–${rangoActivo.horaTermino})`
                      : "Ingresar al portal para reservar"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )
              ) : (
                <button
                  type="button"
                  disabled={!rangoActivo || isSubmitting || faltaDomicilio}
                  onClick={handleConfirmarPortal}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isSubmitting
                    ? "Confirmando reserva..."
                    : rangoActivo
                      ? `Confirmar reserva (${rangoActivo.inicioHora}–${rangoActivo.horaTermino})`
                      : "Confirmar reserva"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
