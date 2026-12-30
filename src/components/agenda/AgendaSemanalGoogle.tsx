"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Home,
  Loader2,
  Plus,
  RefreshCw,
  Video,
  X,
} from "lucide-react";
import {
  MIN_DURACION_POR_MODALIDAD,
  PASO_BLOQUE_MIN,
  calcularBloquesDia,
  calcularCostoClaseUYU,
  diaSemanaIsoDeFecha,
  formatearDiaLargoUY,
  formatearDuracionCorta,
  hoyMontevideoISO,
  maxFechaReservaISO,
  minutosAHora,
  validarRangoBloques,
  type DisponibilidadPayload,
  type ModalidadClase,
} from "@/lib/almanaque";
import type { PortalContextoAgendamiento } from "@/lib/agenda-server";
import {
  agendarClasePortalAction,
  type PortalAgendaState,
} from "@/app/portal/actions";
import { formatearUYU } from "@/lib/money";
import { formatearFechaHoraUY, formatearHoraUY } from "@/lib/time";
import { CopiarEnlaceButton } from "./CopiarEnlaceButton";

export interface MiClaseSemanaItem {
  clase_id: string;
  inicio_at: string;
  fin_at: string;
  modalidad: ModalidadClase;
  ubicacion_o_url: string | null;
  docente_nombre: string;
  alumno_nombre: string;
}

interface AgendaSemanalGoogleProps {
  initialData: DisponibilidadPayload;
  initialPortalContext: PortalContextoAgendamiento;
  initialMisClases: MiClaseSemanaItem[];
  initialNowMs: number;
  usuarioRol: "admin" | "docente" | "alumno" | "tutor" | "pendiente";
}

const ROW_HEIGHT = 28; // px por bloque de 30 min (1 hora = 56 px)
const HORA_INICIO_MIN = 7 * 60; // 07:00
const HORA_FIN_MIN = 23 * 60; // 23:00
const TOTAL_SLOTS = (HORA_FIN_MIN - HORA_INICIO_MIN) / PASO_BLOQUE_MIN; // 32 slots
const DURACIONES_POSIBLES = [60, 90, 120, 150, 180, 210, 240];

const MODALIDADES: {
  id: ModalidadClase;
  corto: string;
  label: string;
  tarifaBase: number;
  Icon: typeof Video;
}[] = [
  {
    id: "online",
    corto: "Zoom",
    label: "Zoom / Online",
    tarifaBase: 500,
    Icon: Video,
  },
  {
    id: "sede",
    corto: "En casa",
    label: "En mi casa (La Blanqueada)",
    tarifaBase: 600,
    Icon: Building2,
  },
  {
    id: "domicilio",
    corto: "Domicilio",
    label: "A domicilio",
    tarifaBase: 750,
    Icon: Home,
  },
];

const EVENT_COLORS: Record<ModalidadClase, string> = {
  online: "border-blue-700 bg-blue-600 text-white shadow-blue-600/20",
  sede: "border-emerald-700 bg-emerald-600 text-white shadow-emerald-600/20",
  domicilio: "border-amber-600 bg-amber-500 text-white shadow-amber-500/20",
};

function sumarDiasISO(fecha: string, dias: number): string {
  const [y, m, d] = fecha.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + dias));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function lunesDeSemanaISO(fecha: string): string {
  const dow = diaSemanaIsoDeFecha(fecha); // 1 = lun ... 7 = dom
  // Si es domingo (7), mostramos la semana entrante (o la que contiene hoy si prefieren; lunes +1 lleva a la semana que empieza mañana)
  if (dow === 7) return sumarDiasISO(fecha, 1);
  return sumarDiasISO(fecha, -(dow - 1));
}

function fechaLocalUY(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Montevideo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function minutosLocalUY(iso: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Montevideo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

function etiquetaDiaCorto(fecha: string): { diaSem: string; num: string } {
  const [y, m, d] = fecha.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  const diaSem = new Intl.DateTimeFormat("es-UY", {
    timeZone: "UTC",
    weekday: "short",
  })
    .format(dt)
    .replace(".", "")
    .toUpperCase();
  return { diaSem, num: String(d ?? 1) };
}

function rangoSemanaLabel(lunes: string, sabado: string): string {
  const [y1, m1, d1] = lunes.split("-").map(Number);
  const [y2, m2, d2] = sabado.split("-").map(Number);
  const f1 = new Date(Date.UTC(y1, (m1 ?? 1) - 1, d1 ?? 1));
  const f2 = new Date(Date.UTC(y2, (m2 ?? 1) - 1, d2 ?? 1));
  const fmt = new Intl.DateTimeFormat("es-UY", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
  return `${fmt.format(f1)} – ${fmt.format(f2)} ${y2}`;
}

export function AgendaSemanalGoogle({
  initialData,
  initialPortalContext,
  initialMisClases,
  initialNowMs,
  usuarioRol,
}: AgendaSemanalGoogleProps) {
  const router = useRouter();
  const [ahoraMs, setAhoraMs] = useState(initialNowMs);
  const hoyISO = useMemo(() => hoyMontevideoISO(ahoraMs), [ahoraMs]);
  const maxFechaISO = useMemo(() => maxFechaReservaISO(ahoraMs), [ahoraMs]);

  const lunesInicial = useMemo(() => lunesDeSemanaISO(hoyISO), [hoyISO]);
  const [lunesSemana, setLunesSemana] = useState(lunesInicial);
  const [disponibilidad, setDisponibilidad] =
    useState<DisponibilidadPayload>(initialData);
  const [contexto, setContexto] =
    useState<PortalContextoAgendamiento>(initialPortalContext);
  const [misClases, setMisClases] =
    useState<MiClaseSemanaItem[]>(initialMisClases);
  const [modalidad, setModalidad] = useState<ModalidadClase>("online");
  const [cargando, setCargando] = useState(false);

  const alumnos = contexto.alumnos ?? [];
  const [alumnoId, setAlumnoId] = useState(alumnos[0]?.alumno_id ?? "");
  const alumnoSeleccionado =
    alumnos.find((a) => a.alumno_id === alumnoId) ?? alumnos[0] ?? null;

  const docentesDisponibles =
    contexto.docentes.length > 0 ? contexto.docentes : disponibilidad.docentes;
  const [docenteId, setDocenteId] = useState(() => {
    if (docentesDisponibles.length <= 1) return docentesDisponibles[0]?.id ?? "";
    const pref = alumnos[0]?.docente_preferido_id;
    if (pref && docentesDisponibles.some((d) => d.id === pref)) return pref;
    return "";
  });

  // Modal de reserva al hacer clic en una celda disponible
  const [slotActivo, setSlotActivo] = useState<{
    fecha: string;
    hora: string;
    minutos: number;
  } | null>(null);
  const [modalidadModal, setModalidadModal] = useState<ModalidadClase>("online");
  const [duracionElegida, setDuracionElegida] = useState<number>(60);
  const [feedback, setFeedback] = useState<{
    tipo: "ok" | "error";
    mensaje: string;
    detalle?: string;
    reserva?: PortalAgendaState["clase"];
  } | null>(null);
  const [isSubmitting, startSubmit] = useTransition();

  const diasSemana = useMemo(
    () => [0, 1, 2, 3, 4, 5].map((offset) => sumarDiasISO(lunesSemana, offset)),
    [lunesSemana],
  );
  const sabadoSemana = diasSemana[5];

  const bufferMin = disponibilidad.buffer_traslado_min ?? 30;
  const minDuracionMod = MIN_DURACION_POR_MODALIDAD[modalidad];

  // Calcular disponibilidad por día (Lunes a Sábado)
  const diasCalculados = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calcularBloquesDia>>();
    for (const fecha of diasSemana) {
      map.set(
        fecha,
        calcularBloquesDia({
          fecha,
          disponibilidad: disponibilidad.disponibilidad,
          ocupados: disponibilidad.ocupados,
          feriados: disponibilidad.feriados,
          modalidad,
          bufferTrasladoMin: bufferMin,
          docenteId: docenteId || null,
          misOcupados: contexto.mis_ocupados ?? [],
          alumnoId: alumnoSeleccionado?.alumno_id ?? null,
          ahoraMs,
        }),
      );
    }
    return map;
  }, [
    diasSemana,
    disponibilidad,
    modalidad,
    bufferMin,
    docenteId,
    contexto.mis_ocupados,
    alumnoSeleccionado?.alumno_id,
    ahoraMs,
  ]);

  // Clases propias del usuario agrupadas por día para pintarlas estilo Google Calendar
  const eventosPropiosPorDia = useMemo(() => {
    const map = new Map<string, MiClaseSemanaItem[]>();
    for (const f of diasSemana) map.set(f, []);
    for (const c of misClases) {
      const f = fechaLocalUY(c.inicio_at);
      const arr = map.get(f);
      if (arr) arr.push(c);
    }
    return map;
  }, [diasSemana, misClases]);

  async function cargarSemana(targetLunes: string) {
    const targetSabado = sumarDiasISO(targetLunes, 5);
    setCargando(true);
    try {
      const res = await fetch(
        `/api/disponibilidad?scope=portal&desde=${targetLunes}&hasta=${targetSabado}`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          disponibilidad?: DisponibilidadPayload;
          contexto?: PortalContextoAgendamiento;
        };
        if (json.disponibilidad) setDisponibilidad(json.disponibilidad);
        if (json.contexto) setContexto(json.contexto);
      }
    } finally {
      setCargando(false);
    }
  }

  function cambiarSemana(deltaDias: number) {
    const nextLunes = sumarDiasISO(lunesSemana, deltaDias);
    setLunesSemana(nextLunes);
    setSlotActivo(null);
    setFeedback(null);
    setAhoraMs(Date.now());
    void cargarSemana(nextLunes);
  }

  function irAHoy() {
    const lunesHoy = lunesDeSemanaISO(hoyISO);
    setLunesSemana(lunesHoy);
    setSlotActivo(null);
    setFeedback(null);
    setAhoraMs(Date.now());
    void cargarSemana(lunesHoy);
  }

  const puedeIrAtras = lunesSemana > lunesInicial;
  const puedeIrAdelante = sumarDiasISO(lunesSemana, 7) <= maxFechaISO;

  // Para el slot abierto en el modal, calculamos qué modalidades cumplen sus condiciones
  const opcionesPorModalidadEnSlot = useMemo(() => {
    const result: Record<
      ModalidadClase,
      {
        diaInfo: ReturnType<typeof calcularBloquesDia> | null;
        duraciones: number[];
        disponible: boolean;
      }
    > = {
      online: { diaInfo: null, duraciones: [], disponible: false },
      sede: { diaInfo: null, duraciones: [], disponible: false },
      domicilio: { diaInfo: null, duraciones: [], disponible: false },
    };

    if (!slotActivo) return result;

    for (const m of ["online", "sede", "domicilio"] as ModalidadClase[]) {
      const diaInfo = calcularBloquesDia({
        fecha: slotActivo.fecha,
        disponibilidad: disponibilidad.disponibilidad,
        ocupados: disponibilidad.ocupados,
        feriados: disponibilidad.feriados,
        modalidad: m,
        bufferTrasladoMin: bufferMin,
        docenteId: docenteId || null,
        misOcupados: contexto.mis_ocupados ?? [],
        alumnoId: alumnoSeleccionado?.alumno_id ?? null,
        ahoraMs,
      });
      const minDur = MIN_DURACION_POR_MODALIDAD[m];
      const duraciones = DURACIONES_POSIBLES.filter((dur) => {
        if (dur < minDur) return false;
        const finHora = minutosAHora(slotActivo.minutos + dur - PASO_BLOQUE_MIN);
        return validarRangoBloques(diaInfo, slotActivo.hora, finHora, m, bufferMin)
          .ok;
      });
      result[m] = {
        diaInfo,
        duraciones,
        disponible: duraciones.length > 0,
      };
    }

    return result;
  }, [
    slotActivo,
    disponibilidad,
    bufferMin,
    docenteId,
    contexto.mis_ocupados,
    alumnoSeleccionado?.alumno_id,
    ahoraMs,
  ]);

  const duracionesValidasSlot =
    opcionesPorModalidadEnSlot[modalidadModal]?.duraciones ?? [];

  const faltaDomicilio =
    modalidadModal === "domicilio" &&
    Boolean(alumnoSeleccionado) &&
    !alumnoSeleccionado!.direccion_validada;

  function abrirSlot(fecha: string, hora: string, minutos: number) {
    const diaInfo = diasCalculados.get(fecha);
    if (!diaInfo) return;
    const validas = DURACIONES_POSIBLES.filter((dur) => {
      if (dur < minDuracionMod) return false;
      const finHora = minutosAHora(minutos + dur - PASO_BLOQUE_MIN);
      return validarRangoBloques(diaInfo, hora, finHora, modalidad, bufferMin).ok;
    });
    if (validas.length === 0) return;

    setSlotActivo({ fecha, hora, minutos });
    setModalidadModal(modalidad);
    setDuracionElegida(validas[0]);
    setFeedback(null);
  }

  function confirmarReservaSlot() {
    if (!slotActivo || faltaDomicilio) return;
    const diaInfo = opcionesPorModalidadEnSlot[modalidadModal]?.diaInfo;
    if (!diaInfo) return;

    const finHora = minutosAHora(
      slotActivo.minutos + duracionElegida - PASO_BLOQUE_MIN,
    );
    const rango = validarRangoBloques(
      diaInfo,
      slotActivo.hora,
      finHora,
      modalidadModal,
      bufferMin,
    );
    if (!rango.ok) return;

    const fd = new FormData();
    fd.set("fecha", slotActivo.fecha);
    fd.set("hora", slotActivo.hora);
    fd.set("duracion_min", String(duracionElegida));
    fd.set("modalidad", modalidadModal);

    const docenteElegido =
      docenteId ||
      (rango.docentesComunesIds.length === 1 ? rango.docentesComunesIds[0] : "");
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
        await cargarSemana(lunesSemana);
        return;
      }

      if (res.clase) {
        const docenteNom =
          docentesDisponibles.find((d) => d.id === docenteElegido)?.nombre ??
          docentesDisponibles[0]?.nombre ??
          "Docente";
        setMisClases((prev) => [
          ...prev,
          {
            clase_id: res.clase!.clase_id,
            inicio_at: res.clase!.inicio_at,
            fin_at: res.clase!.fin_at,
            modalidad: res.clase!.modalidad,
            ubicacion_o_url: res.clase!.ubicacion_o_url,
            docente_nombre: docenteNom,
            alumno_nombre: alumnoSeleccionado?.nombre_completo ?? "Alumno",
          },
        ]);
      }

      setFeedback({
        tipo: "ok",
        mensaje: res.message ?? "¡Clase reservada correctamente!",
        detalle: res.clase
          ? `${formatearFechaHoraUY(res.clase.inicio_at)} – ${formatearHoraUY(res.clase.fin_at)} (${formatearDuracionCorta(duracionElegida)})`
          : undefined,
        reserva: res.clase,
      });
      setAhoraMs(Date.now());
      await cargarSemana(lunesSemana);
      router.refresh();
    });
  }

  const slotsIndices = useMemo(
    () => Array.from({ length: TOTAL_SLOTS }, (_, i) => i),
    [],
  );

  const horasLabels = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        hora: `${String(7 + i).padStart(2, "0")}:00`,
        topPx: i * 2 * ROW_HEIGHT,
      })),
    [],
  );

  const costoModal = slotActivo
    ? calcularCostoClaseUYU(slotActivo.fecha, modalidadModal, duracionElegida)
    : null;

  return (
    <div className="space-y-4">
      {/* Barra superior estilo Google Calendar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/90 p-3.5 shadow-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={irAHoy}
            disabled={cargando}
            className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-50"
          >
            Hoy
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => cambiarSemana(-7)}
              disabled={!puedeIrAtras || cargando}
              aria-label="Semana anterior"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => cambiarSemana(7)}
              disabled={!puedeIrAdelante || cargando}
              aria-label="Semana siguiente"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center gap-1.5 pl-1">
            <CalendarDays className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-sm font-bold text-foreground sm:text-base">
              {rangoSemanaLabel(lunesSemana, sabadoSemana)}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void cargarSemana(lunesSemana)}
            disabled={cargando}
            aria-label="Actualizar semana"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted transition hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${cargando ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Selector de modalidad */}
        <div className="flex flex-wrap items-center gap-1.5">
          {MODALIDADES.map(({ id, corto, tarifaBase, Icon }) => {
            const activo = modalidad === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setModalidad(id);
                  setSlotActivo(null);
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  activo
                    ? "border-accent bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs"
                    : "border-border bg-surface text-foreground hover:bg-surface-muted"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{corto}</span>
                <span
                  className={`font-mono text-[10px] ${
                    activo ? "text-white/85" : "text-muted"
                  }`}
                >
                  {formatearUYU(tarifaBase)}/h
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Leyenda simple: tus reservas vs disponibles */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-border bg-surface" />
            Disponible (clic para reservar)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-blue-600" />
            Tus clases reservadas
          </span>
        </div>
        <span className="font-mono text-[11px]">
          Lunes a sábado · 07:00 – 23:00 (UY)
        </span>
      </div>

      {/* Grilla semanal estilo Google Calendar */}
      <div className="overflow-x-auto rounded-2xl border border-border/80 bg-surface shadow-xs">
        <div className="min-w-[740px]">
          {/* Cabecera días Lunes..Sábado */}
          <div className="grid grid-cols-[64px_repeat(6,minmax(0,1fr))] border-b border-border bg-surface-muted/40">
            <div className="border-r border-border p-2 text-center font-mono text-[10px] font-medium text-muted">
              GMT-3
            </div>
            {diasSemana.map((fecha) => {
              const { diaSem, num } = etiquetaDiaCorto(fecha);
              const esHoy = fecha === hoyISO;
              return (
                <div
                  key={fecha}
                  className="border-r border-border px-2 py-2.5 text-center last:border-r-0"
                >
                  <p
                    className={`text-[10px] font-semibold tracking-wider ${
                      esHoy ? "text-accent" : "text-muted"
                    }`}
                  >
                    {diaSem}
                  </p>
                  <p
                    className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full font-mono text-sm font-bold ${
                      esHoy
                        ? "bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xs"
                        : "text-foreground"
                    }`}
                  >
                    {num}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Cuerpo horario 07:00 a 23:00 */}
          <div className="grid grid-cols-[64px_repeat(6,minmax(0,1fr))]">
            {/* Eje horario izquierdo */}
            <div
              className="relative border-r border-border bg-surface-muted/20"
              style={{ height: TOTAL_SLOTS * ROW_HEIGHT }}
            >
              {horasLabels.map((h) => (
                <div
                  key={h.hora}
                  style={{ top: h.topPx }}
                  className="absolute inset-x-0 -translate-y-2 pr-2 text-right font-mono text-[10px] font-medium text-muted"
                >
                  {h.hora}
                </div>
              ))}
            </div>

            {/* 6 columnas de días (Lunes a Sábado) */}
            {diasSemana.map((fecha) => {
              const diaInfo = diasCalculados.get(fecha);
              const porMin = new Map(
                (diaInfo?.bloques ?? []).map((b) => [b.minutosInicio, b]),
              );
              const esPasadoDia = fecha < hoyISO;
              const eventosDia = eventosPropiosPorDia.get(fecha) ?? [];

              return (
                <div
                  key={fecha}
                  className="relative border-r border-border last:border-r-0"
                  style={{ height: TOTAL_SLOTS * ROW_HEIGHT }}
                >
                  {/* Celdas de 30 min */}
                  {slotsIndices.map((idx) => {
                    const minInicio = HORA_INICIO_MIN + idx * PASO_BLOQUE_MIN;
                    const horaStr = minutosAHora(minInicio);
                    const bloque = porMin.get(minInicio);
                    const esHoraEnPunto = minInicio % 60 === 0;

                    const disponibleParaIniciar =
                      !esPasadoDia &&
                      Boolean(bloque?.disponible) &&
                      diaInfo !== undefined &&
                      validarRangoBloques(
                        diaInfo,
                        horaStr,
                        minutosAHora(
                          minInicio + minDuracionMod - PASO_BLOQUE_MIN,
                        ),
                        modalidad,
                        bufferMin,
                      ).ok;

                    if (disponibleParaIniciar) {
                      return (
                        <button
                          key={horaStr}
                          type="button"
                          onClick={() => abrirSlot(fecha, horaStr, minInicio)}
                          style={{ height: ROW_HEIGHT }}
                          title={`Reservar ${formatearDiaLargoUY(fecha)} desde ${horaStr}`}
                          className={`group flex w-full items-center justify-between border-b px-1.5 text-left transition hover:bg-blue-50/90 ${
                            esHoraEnPunto
                              ? "border-border/80"
                              : "border-dashed border-border/40"
                          }`}
                        >
                          <span className="font-mono text-[10px] font-medium text-transparent transition group-hover:text-blue-700">
                            {horaStr}
                          </span>
                          <Plus
                            className="h-3 w-3 text-transparent transition group-hover:text-blue-600"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    }

                    // Ocupado / pasado / no disponible: no mostrar datos, celda limpia apagada
                    return (
                      <div
                        key={horaStr}
                        style={{ height: ROW_HEIGHT }}
                        aria-hidden="true"
                        className={`w-full border-b bg-surface-muted/45 ${
                          esHoraEnPunto
                            ? "border-border/70"
                            : "border-dashed border-border/35"
                        }`}
                      />
                    );
                  })}

                  {/* Bloques reservados propios del usuario (estilo Google Calendar) */}
                  {eventosDia.map((ev) => {
                    const startMin = minutosLocalUY(ev.inicio_at);
                    const endMin = minutosLocalUY(ev.fin_at);
                    const clampedStart = Math.max(startMin, HORA_INICIO_MIN);
                    const clampedEnd = Math.min(endMin, HORA_FIN_MIN);
                    if (clampedEnd <= clampedStart) return null;

                    const topPx =
                      ((clampedStart - HORA_INICIO_MIN) / PASO_BLOQUE_MIN) *
                      ROW_HEIGHT;
                    const heightPx = Math.max(
                      ROW_HEIGHT,
                      ((clampedEnd - clampedStart) / PASO_BLOQUE_MIN) *
                        ROW_HEIGHT -
                        2,
                    );

                    const esZoomUrl =
                      ev.modalidad === "online" &&
                      ev.ubicacion_o_url?.startsWith("https://");

                    return (
                      <div
                        key={ev.clase_id}
                        style={{ top: topPx + 1, height: heightPx }}
                        className={`absolute inset-x-1 z-10 flex flex-col justify-between overflow-hidden rounded-lg border px-2 py-1 text-[11px] shadow-sm ${EVENT_COLORS[ev.modalidad]}`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold leading-tight">
                            {usuarioRol === "tutor"
                              ? ev.alumno_nombre
                              : ev.docente_nombre}
                          </p>
                          <p className="truncate font-mono text-[10px] opacity-90">
                            {formatearHoraUY(ev.inicio_at)}–
                            {formatearHoraUY(ev.fin_at)}
                          </p>
                        </div>

                        {heightPx >= 48 ? (
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <span className="truncate opacity-90">
                              {ev.modalidad === "online"
                                ? "Zoom"
                                : ev.modalidad === "sede"
                                  ? "En casa"
                                  : "Domicilio"}
                            </span>
                            {esZoomUrl ? (
                              <a
                                href={ev.ubicacion_o_url!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-0.5 rounded bg-white/20 px-1.5 py-0.5 font-semibold hover:bg-white/30"
                              >
                                Zoom
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal rápido para completar reserva desde la agenda semanal */}
      {slotActivo ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="semana-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) {
              setSlotActivo(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="semana-modal-title"
                  className="text-base font-bold text-foreground"
                >
                  Completar reserva
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  {formatearDiaLargoUY(slotActivo.fecha)} · Inicio{" "}
                  <strong className="font-mono text-foreground">
                    {slotActivo.hora}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSlotActivo(null)}
                disabled={isSubmitting}
                aria-label="Cerrar"
                className="rounded-lg p-1.5 text-muted transition hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {alumnos.length > 1 ? (
                <div className="space-y-1">
                  <label
                    htmlFor="sem-alumno"
                    className="block font-medium text-muted"
                  >
                    Alumno
                  </label>
                  <select
                    id="sem-alumno"
                    value={alumnoSeleccionado?.alumno_id ?? ""}
                    onChange={(e) => setAlumnoId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground"
                  >
                    {alumnos.map((a) => (
                      <option key={a.alumno_id} value={a.alumno_id}>
                        {a.nombre_completo}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {docentesDisponibles.length > 1 ? (
                <div className="space-y-1">
                  <label
                    htmlFor="sem-docente"
                    className="block font-medium text-muted"
                  >
                    Docente
                  </label>
                  <select
                    id="sem-docente"
                    value={docenteId}
                    onChange={(e) => setDocenteId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground"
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

              <div className="space-y-1.5">
                <span className="block font-medium text-muted">Modalidad</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {MODALIDADES.map(({ id, corto, tarifaBase, Icon }) => {
                    const infoMod = opcionesPorModalidadEnSlot[id];
                    const sinDirDom =
                      id === "domicilio" &&
                      Boolean(alumnoSeleccionado) &&
                      !alumnoSeleccionado!.direccion_validada;
                    const habilitada = infoMod.disponible && !sinDirDom;
                    const activa = modalidadModal === id;

                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={!habilitada}
                        onClick={() => {
                          setModalidadModal(id);
                          setFeedback(null);
                          if (
                            infoMod.duraciones.length > 0 &&
                            !infoMod.duraciones.includes(duracionElegida)
                          ) {
                            setDuracionElegida(infoMod.duraciones[0]);
                          }
                        }}
                        className={`flex flex-col items-start rounded-xl border p-2 text-left transition ${
                          !habilitada
                            ? "cursor-not-allowed border-border/50 bg-surface-muted/40 text-muted opacity-55"
                            : activa
                              ? "border-accent bg-accent/10 text-foreground ring-1 ring-accent"
                              : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          <Icon
                            className={`h-3.5 w-3.5 ${
                              activa ? "text-accent" : "text-muted"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-semibold">{corto}</span>
                        </div>
                        <span className="mt-0.5 text-[10px] text-muted">
                          {!habilitada
                            ? sinDirDom
                              ? "Sin dirección"
                              : id === "domicilio"
                                ? "Requiere 2h ±30m"
                                : "No disp."
                            : `${formatearUYU(tarifaBase)}/h`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block font-medium text-muted">
                  Duración ({MODALIDADES.find((m) => m.id === modalidadModal)?.label})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {duracionesValidasSlot.map((dur) => {
                    const finLabel = minutosAHora(slotActivo.minutos + dur);
                    const activa = duracionElegida === dur;
                    return (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setDuracionElegida(dur)}
                        className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                          activa
                            ? "border-accent bg-accent text-white"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        {formatearDuracionCorta(dur)} (hasta {finLabel})
                      </button>
                    );
                  })}
                </div>
              </div>

              {costoModal ? (
                <div className="flex items-baseline justify-between rounded-xl bg-surface-muted px-3.5 py-2.5">
                  <span className="text-muted">
                    Tarifa: {formatearUYU(costoModal.tarifaHoraFinal)}/h
                  </span>
                  <span className="font-mono text-sm font-bold text-foreground">
                    Total: {formatearUYU(costoModal.totalUYU)}{" "}
                    <span className="font-sans text-[10px] font-normal text-muted">
                      (sin pago en línea)
                    </span>
                  </span>
                </div>
              ) : null}

              {faltaDomicilio ? (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
                  Todavía no tenés una dirección validada para domicilio. Elegí Zoom o En casa.
                </p>
              ) : null}

              {feedback ? (
                <div
                  role={feedback.tipo === "ok" ? "status" : "alert"}
                  className={`rounded-xl border p-3 ${
                    feedback.tipo === "ok"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {feedback.tipo === "ok" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <div className="space-y-1.5">
                      <p className="font-semibold">{feedback.mensaje}</p>
                      {feedback.detalle ? (
                        <p className="font-mono text-[11px]">{feedback.detalle}</p>
                      ) : null}
                      {feedback.tipo === "ok" &&
                      feedback.reserva?.ubicacion_o_url?.startsWith("https://") ? (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <a
                            href={feedback.reserva.ubicacion_o_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Abrir en Zoom
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <CopiarEnlaceButton url={feedback.reserva.ubicacion_o_url} />
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link
                  href={`/portal/agendar?fecha=${slotActivo.fecha}&hora=${slotActivo.hora}&modalidad=${modalidadModal}&duracion=${duracionElegida}`}
                  className="text-[11px] font-medium text-accent hover:underline"
                >
                  Abrir en almanaque mensual
                </Link>

                {feedback?.tipo === "ok" ? (
                  <button
                    type="button"
                    onClick={() => setSlotActivo(null)}
                    className="rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-background"
                  >
                    Listo
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting || faltaDomicilio || duracionesValidasSlot.length === 0}
                    onClick={confirmarReservaSlot}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CalendarCheck2 className="h-3.5 w-3.5" />
                    )}
                    {isSubmitting ? "Confirmando..." : "Confirmar reserva"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
