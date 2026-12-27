import { LOCALE_UY, ZONA_HORARIA } from "./time";

export type ModalidadClase = "online" | "sede" | "domicilio";
export type DuracionMin = number;
export type TurnoDia = "manana" | "tarde" | "noche";

export const PASO_BLOQUE_MIN = 30;
export const MAX_DURACION_MIN = 240;

export const MIN_DURACION_POR_MODALIDAD: Record<ModalidadClase, number> = {
  online: 60,
  sede: 60,
  domicilio: 120,
};

export const TARIFAS_HORA_UYU: Record<ModalidadClase, number> = {
  online: 500,
  sede: 600,
  domicilio: 750,
};

export const RECARGO_DOMINGO_FACTOR = 1.5;

export const TURNOS_ORDEN: TurnoDia[] = ["manana", "tarde", "noche"];

export const TURNOS_META: Record<
  TurnoDia,
  { id: TurnoDia; label: string; rangoLabel: string; inicioMin: number; finMin: number }
> = {
  manana: {
    id: "manana",
    label: "Mañana",
    rangoLabel: "07:00 – 12:00",
    inicioMin: 7 * 60,
    finMin: 12 * 60,
  },
  tarde: {
    id: "tarde",
    label: "Tarde",
    rangoLabel: "12:00 – 18:00",
    inicioMin: 12 * 60,
    finMin: 18 * 60,
  },
  noche: {
    id: "noche",
    label: "Noche",
    rangoLabel: "18:00 – 23:00",
    inicioMin: 18 * 60,
    finMin: 23 * 60,
  },
};

export interface DisponibilidadBloque {
  id?: string;
  docente_id: string;
  dia_semana: number; // ISO: 1 = lunes ... 7 = domingo
  hora_inicio: string; // "HH:MM"
  hora_fin: string; // "HH:MM"
  modalidades: ModalidadClase[];
}

export interface IntervaloOcupado {
  docente_id: string | null; // null = bloqueo global externo (ej. Google Calendar)
  inicio_at: string;
  fin_at: string;
  alumno_id?: string;
}

export interface FeriadoItem {
  fecha: string; // "YYYY-MM-DD"
  nombre: string;
}

export interface DocenteOpcion {
  id: string;
  nombre: string;
}

export interface AlumnoPortalOpcion {
  alumno_id: string;
  nombre_completo: string;
  direccion_validada: boolean;
  saldo_horas: number;
  docente_preferido_id: string | null;
}

export interface GoogleCalendarEstado {
  habilitado: boolean;
  sincronizado: boolean;
}

export interface DisponibilidadPayload {
  tenant_id: string | null;
  tenant_nombre?: string;
  zona_horaria?: string;
  direccion_sede?: string;
  buffer_traslado_min: number;
  minutos_cancelacion?: number;
  desde: string;
  hasta: string;
  docentes: DocenteOpcion[];
  disponibilidad: DisponibilidadBloque[];
  ocupados: IntervaloOcupado[];
  feriados: FeriadoItem[];
  google_calendar?: GoogleCalendarEstado;
}

export type BloqueMotivo =
  | "ocupado"
  | "traslado"
  | "pasado"
  | "fuera_rango"
  | "alumno_ocupado"
  | "insuficiente";

export interface BloqueHorario30 {
  hora: string; // "18:00"
  horaFin: string; // "18:30"
  minutosInicio: number;
  turno: TurnoDia;
  inicioAt: string;
  finAt: string;
  disponible: boolean;
  motivo?: BloqueMotivo;
  docentesLibresIds: string[];
}

export interface DiaBloquesDisponibilidad {
  fecha: string;
  esFeriado: boolean;
  feriadoNombre: string | null;
  fueraDeRango: boolean;
  tieneBloqueHorario: boolean;
  totalBloquesLibres: number;
  bloques: BloqueHorario30[];
  libresPorTurno: Record<TurnoDia, number>;
}

export interface ResultadoRangoBloques {
  ok: boolean;
  error?: string;
  inicioHora: string;
  finHora: string;
  horaTermino: string;
  duracionMin: number;
  bloquesSeleccionados: string[];
  docentesComunesIds: string[];
  inicioAt: string;
  finAt: string;
  bloqueInicioAt: string;
  bloqueFinAt: string;
}

export interface ResumenTurnoModalidad {
  online: number;
  sede: number;
  domicilio: number;
}

export interface DisponibilidadTurnosPorModalidad {
  porTurno: Record<TurnoDia, ResumenTurnoModalidad>;
  totalPorModalidad: ResumenTurnoModalidad;
}

export interface CeldaCalendario {
  fecha: string;
  dia: number;
  enMes: boolean;
  diaSemanaIso: number; // 1 = lunes ... 7 = domingo
}

export interface OpcionesCalculoDia {
  fecha: string;
  disponibilidad: DisponibilidadBloque[];
  ocupados: IntervaloOcupado[];
  feriados: FeriadoItem[];
  modalidad: ModalidadClase;
  bufferTrasladoMin: number;
  docenteId?: string | null;
  misOcupados?: IntervaloOcupado[];
  alumnoId?: string | null;
  ahoraMs?: number;
  leadTimeMin?: number;
  maxDiasFuturo?: number;
}

const OFFSET_UYT = "-03:00";

const formatterIsoFechaUY = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_HORARIA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const formatterMesUY = new Intl.DateTimeFormat(LOCALE_UY, {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});

const formatterDiaLargoUY = new Intl.DateTimeFormat(LOCALE_UY, {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseFechaUTC(fecha: string): Date {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}

function formatFechaUTC(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function esFechaISO(valor: string | undefined | null): valor is string {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const d = parseFechaUTC(valor);
  return formatFechaUTC(d) === valor;
}

export function esHoraHHMM(valor: string | undefined | null): valor is string {
  if (!valor || !/^\d{2}:\d{2}$/.test(valor)) return false;
  const [h, m] = valor.split(":").map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function esDuracionValida(
  duracionMin: number,
  modalidad: ModalidadClase,
): boolean {
  if (!Number.isInteger(duracionMin)) return false;
  if (duracionMin % PASO_BLOQUE_MIN !== 0) return false;
  if (duracionMin > MAX_DURACION_MIN) return false;
  return duracionMin >= MIN_DURACION_POR_MODALIDAD[modalidad];
}

export function horaAMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function minutosAHora(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function turnoDeMinutos(min: number): TurnoDia {
  if (min < 12 * 60) return "manana";
  if (min < 18 * 60) return "tarde";
  return "noche";
}

export function formatearDuracionCorta(duracionMin: number): string {
  const horas = duracionMin / 60;
  const texto = Number.isInteger(horas)
    ? String(horas)
    : horas.toFixed(1).replace(".", ",");
  return `${texto} h`;
}

export function diaSemanaIsoDeFecha(fecha: string): number {
  const day = parseFechaUTC(fecha).getUTCDay(); // 0 = domingo ... 6 = sábado
  return day === 0 ? 7 : day; // 1 = lunes ... 7 = domingo
}

export function esDomingoFecha(fecha: string): boolean {
  return diaSemanaIsoDeFecha(fecha) === 7;
}

export function calcularCostoClaseUYU(
  fecha: string,
  modalidad: ModalidadClase,
  duracionMin: number,
): {
  tarifaBaseHora: number;
  esDomingo: boolean;
  recargoDomingoPct: number;
  tarifaHoraFinal: number;
  totalUYU: number;
} {
  const tarifaBaseHora = TARIFAS_HORA_UYU[modalidad];
  const esDomingo = esDomingoFecha(fecha);
  const tarifaHoraFinal = esDomingo
    ? Math.round(tarifaBaseHora * RECARGO_DOMINGO_FACTOR)
    : tarifaBaseHora;
  const totalUYU = Math.round((tarifaHoraFinal * duracionMin) / 60);
  return {
    tarifaBaseHora,
    esDomingo,
    recargoDomingoPct: esDomingo ? 50 : 0,
    tarifaHoraFinal,
    totalUYU,
  };
}

export function hoyMontevideoISO(ahoraMs: number = Date.now()): string {
  return formatterIsoFechaUY.format(new Date(ahoraMs));
}

export function anioMesDeFecha(fecha: string): { anio: number; mes: number } {
  const [y, m] = fecha.split("-").map(Number);
  return { anio: y ?? 2026, mes: m ?? 1 };
}

export function rangoMesISO(
  anio: number,
  mes: number,
): { desde: string; hasta: string } {
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return {
    desde: `${anio}-${pad2(mes)}-01`,
    hasta: `${anio}-${pad2(mes)}-${pad2(ultimoDia)}`,
  };
}

export function sumarMeses(
  anio: number,
  mes: number,
  delta: number,
): { anio: number; mes: number } {
  const d = new Date(Date.UTC(anio, mes - 1 + delta, 1));
  return { anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1 };
}

export function maxFechaReservaISO(ahoraMs: number = Date.now()): string {
  const hoy = hoyMontevideoISO(ahoraMs);
  const { anio, mes } = anioMesDeFecha(hoy);
  const siguiente = sumarMeses(anio, mes, 1);
  return rangoMesISO(siguiente.anio, siguiente.mes).hasta;
}

export function etiquetaMesUY(anio: number, mes: number): string {
  const label = formatterMesUY.format(new Date(Date.UTC(anio, mes - 1, 1)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatearDiaLargoUY(fecha: string): string {
  const label = formatterDiaLargoUY.format(parseFechaUTC(fecha));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function construirGrillaMensual(
  anio: number,
  mes: number,
): CeldaCalendario[] {
  const primero = new Date(Date.UTC(anio, mes - 1, 1));
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const offsetInicio = (primero.getUTCDay() + 6) % 7; // lunes = 0 ... domingo = 6

  const totalCeldas = Math.ceil((offsetInicio + ultimoDia) / 7) * 7;
  const celdas: CeldaCalendario[] = [];

  for (let i = 0; i < totalCeldas; i++) {
    const d = new Date(Date.UTC(anio, mes - 1, 1 - offsetInicio + i));
    const fecha = formatFechaUTC(d);
    const enMes = d.getUTCFullYear() === anio && d.getUTCMonth() + 1 === mes;
    const day = d.getUTCDay();
    celdas.push({
      fecha,
      dia: d.getUTCDate(),
      enMes,
      diaSemanaIso: day === 0 ? 7 : day,
    });
  }

  return celdas;
}

function solapa(aIni: number, aFin: number, bIni: number, bFin: number): boolean {
  return aIni < bFin && aFin > bIni;
}

function libresPorTurnoVacio(): Record<TurnoDia, number> {
  return { manana: 0, tarde: 0, noche: 0 };
}

export function calcularBloquesDia(
  opciones: OpcionesCalculoDia,
): DiaBloquesDisponibilidad {
  const {
    fecha,
    disponibilidad,
    ocupados,
    feriados,
    modalidad,
    bufferTrasladoMin,
    docenteId = null,
    misOcupados = [],
    alumnoId = null,
    ahoraMs = Date.now(),
    leadTimeMin = 30,
    maxDiasFuturo,
  } = opciones;

  const feriado = feriados.find((f) => f.fecha === fecha) ?? null;
  const esFeriado = feriado !== null;

  const dow = diaSemanaIsoDeFecha(fecha);
  const bloquesDelDia = disponibilidad.filter(
    (b) =>
      b.dia_semana === dow &&
      b.modalidades.includes(modalidad) &&
      (docenteId ? b.docente_id === docenteId : true),
  );

  const finDiaMs = new Date(`${fecha}T23:59:59${OFFSET_UYT}`).getTime();
  const inicioDiaMs = new Date(`${fecha}T00:00:00${OFFSET_UYT}`).getTime();
  const minInicioMs = ahoraMs + leadTimeMin * 60_000;
  const maxInicioMs =
    typeof maxDiasFuturo === "number"
      ? ahoraMs + maxDiasFuturo * 86_400_000
      : new Date(`${maxFechaReservaISO(ahoraMs)}T23:59:59${OFFSET_UYT}`).getTime();
  const fueraDeRango = finDiaMs < minInicioMs || inicioDiaMs > maxInicioMs;

  if (bloquesDelDia.length === 0) {
    return {
      fecha,
      esFeriado,
      feriadoNombre: feriado?.nombre ?? null,
      fueraDeRango,
      tieneBloqueHorario: false,
      totalBloquesLibres: 0,
      bloques: [],
      libresPorTurno: libresPorTurnoVacio(),
    };
  }

  if (esFeriado) {
    return {
      fecha,
      esFeriado: true,
      feriadoNombre: feriado?.nombre ?? null,
      fueraDeRango,
      tieneBloqueHorario: true,
      totalBloquesLibres: 0,
      bloques: [],
      libresPorTurno: libresPorTurnoVacio(),
    };
  }

  // Generar todos los bloques elementales de 30 minutos cubiertos por al menos una franja
  const minutosSet = new Set<number>();
  const docentesSet = new Set<string>();
  for (const b of bloquesDelDia) {
    docentesSet.add(b.docente_id);
    const bIni = horaAMinutos(b.hora_inicio);
    const bFin = horaAMinutos(b.hora_fin);
    for (let m = bIni; m + PASO_BLOQUE_MIN <= bFin; m += PASO_BLOQUE_MIN) {
      minutosSet.add(m);
    }
  }

  const minutosOrdenados = [...minutosSet].sort((a, b) => a - b);
  const docentesLista = [...docentesSet];
  const bufferMs =
    (modalidad === "domicilio" ? bufferTrasladoMin : 0) * 60_000;
  const minBloques = MIN_DURACION_POR_MODALIDAD[modalidad] / PASO_BLOQUE_MIN;

  const ocupadosParsed = ocupados.map((o) => ({
    docente_id: o.docente_id,
    ini: new Date(o.inicio_at).getTime(),
    fin: new Date(o.fin_at).getTime(),
  }));

  const misOcupadosParsed = misOcupados
    .filter((o) => (!alumnoId || !o.alumno_id ? true : o.alumno_id === alumnoId))
    .map((o) => ({
      ini: new Date(o.inicio_at).getTime(),
      fin: new Date(o.fin_at).getTime(),
    }));

  // 1. Calcular qué docentes tienen libre cada bloque de 30m antes del filtro de racha mínima
  const estadoPorMinuto = new Map<
    number,
    {
      inicioAt: string;
      finAt: string;
      inicioMs: number;
      pasado: boolean;
      fueraRango: boolean;
      alumnoOcupado: boolean;
      huboBloqueoTraslado: boolean;
      docentesBaseLibres: string[];
    }
  >();

  const libresPorDocente = new Map<string, number[]>();
  for (const dId of docentesLista) {
    libresPorDocente.set(dId, []);
  }

  for (const m of minutosOrdenados) {
    const hora = minutosAHora(m);
    const inicioAt = `${fecha}T${hora}:00${OFFSET_UYT}`;
    const inicioMs = new Date(inicioAt).getTime();
    const finMs = inicioMs + PASO_BLOQUE_MIN * 60_000;
    const finAt = new Date(finMs).toISOString();

    const pasado = inicioMs < minInicioMs;
    const fueraRango = inicioMs > maxInicioMs;
    const alumnoOcupado = misOcupadosParsed.some((o) =>
      solapa(inicioMs, finMs, o.ini, o.fin),
    );

    const docentesQueCubren = docentesLista.filter((dId) =>
      bloquesDelDia.some(
        (b) =>
          b.docente_id === dId &&
          horaAMinutos(b.hora_inicio) <= m &&
          horaAMinutos(b.hora_fin) >= m + PASO_BLOQUE_MIN,
      ),
    );

    const ocupadoGlobalDirecto = ocupadosParsed.some(
      (o) => o.docente_id === null && solapa(inicioMs, finMs, o.ini, o.fin),
    );
    const ocupadoGlobalTraslado =
      bufferMs > 0 &&
      !ocupadoGlobalDirecto &&
      ocupadosParsed.some(
        (o) =>
          o.docente_id === null &&
          solapa(inicioMs, finMs, o.ini - bufferMs, o.fin + bufferMs),
      );

    let huboBloqueoTraslado = ocupadoGlobalTraslado;
    const docentesBaseLibres: string[] = [];

    if (!pasado && !fueraRango && !alumnoOcupado && !ocupadoGlobalDirecto && !ocupadoGlobalTraslado) {
      for (const dId of docentesQueCubren) {
        const directo = ocupadosParsed.some(
          (o) => o.docente_id === dId && solapa(inicioMs, finMs, o.ini, o.fin),
        );
        if (directo) continue;

        const traslado =
          bufferMs > 0 &&
          ocupadosParsed.some(
            (o) =>
              o.docente_id === dId &&
              solapa(inicioMs, finMs, o.ini - bufferMs, o.fin + bufferMs),
          );
        if (traslado) {
          huboBloqueoTraslado = true;
          continue;
        }

        docentesBaseLibres.push(dId);
        libresPorDocente.get(dId)?.push(m);
      }
    }

    estadoPorMinuto.set(m, {
      inicioAt,
      finAt,
      inicioMs,
      pasado,
      fueraRango,
      alumnoOcupado,
      huboBloqueoTraslado,
      docentesBaseLibres,
    });
  }

  // 2. Filtrar por racha contigua mínima (domicilio: 4 bloques = 2 h; online/sede: 2 bloques = 1 h)
  const docentesValidosPorMin = new Map<number, string[]>();
  for (const dId of docentesLista) {
    const mins = (libresPorDocente.get(dId) ?? []).sort((a, b) => a - b);
    let idx = 0;
    while (idx < mins.length) {
      let fin = idx;
      while (fin + 1 < mins.length && mins[fin + 1] === mins[fin] + PASO_BLOQUE_MIN) {
        fin++;
      }
      const largoRacha = fin - idx + 1;
      if (largoRacha >= minBloques) {
        for (let k = idx; k <= fin; k++) {
          const mm = mins[k];
          const lista = docentesValidosPorMin.get(mm) ?? [];
          lista.push(dId);
          docentesValidosPorMin.set(mm, lista);
        }
      }
      idx = fin + 1;
    }
  }

  const libresPorTurno = libresPorTurnoVacio();
  const bloques: BloqueHorario30[] = [];

  for (const m of minutosOrdenados) {
    const st = estadoPorMinuto.get(m)!;
    const docentesLibresIds = docentesValidosPorMin.get(m) ?? [];
    const turno = turnoDeMinutos(m);

    let motivo: BloqueMotivo | undefined;
    if (st.pasado) {
      motivo = "pasado";
    } else if (st.fueraRango) {
      motivo = "fuera_rango";
    } else if (st.alumnoOcupado) {
      motivo = "alumno_ocupado";
    } else if (docentesLibresIds.length === 0) {
      if (st.docentesBaseLibres.length > 0) {
        motivo = "insuficiente";
      } else if (st.huboBloqueoTraslado) {
        motivo = "traslado";
      } else {
        motivo = "ocupado";
      }
    }

    const disponible = motivo === undefined && docentesLibresIds.length > 0;
    if (disponible) {
      libresPorTurno[turno] += 1;
    }

    bloques.push({
      hora: minutosAHora(m),
      horaFin: minutosAHora(m + PASO_BLOQUE_MIN),
      minutosInicio: m,
      turno,
      inicioAt: st.inicioAt,
      finAt: st.finAt,
      disponible,
      motivo,
      docentesLibresIds,
    });
  }

  return {
    fecha,
    esFeriado: false,
    feriadoNombre: null,
    fueraDeRango,
    tieneBloqueHorario: true,
    totalBloquesLibres:
      libresPorTurno.manana + libresPorTurno.tarde + libresPorTurno.noche,
    bloques,
    libresPorTurno,
  };
}

export function calcularResumenMesBloques(
  anio: number,
  mes: number,
  opcionesBase: Omit<OpcionesCalculoDia, "fecha">,
): Record<string, DiaBloquesDisponibilidad> {
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const mapa: Record<string, DiaBloquesDisponibilidad> = {};

  for (let d = 1; d <= ultimoDia; d++) {
    const fecha = `${anio}-${pad2(mes)}-${pad2(d)}`;
    mapa[fecha] = calcularBloquesDia({ ...opcionesBase, fecha });
  }

  return mapa;
}

export function encontrarPrimerDiaConBloques(
  resumen: Record<string, DiaBloquesDisponibilidad>,
  fechaPreferida?: string | null,
): string | null {
  if (fechaPreferida && resumen[fechaPreferida]) {
    return fechaPreferida;
  }

  const fechas = Object.keys(resumen).sort();
  const conLibres = fechas.find((f) => resumen[f].totalBloquesLibres > 0);
  if (conLibres) return conLibres;

  const conHorario = fechas.find(
    (f) => resumen[f].tieneBloqueHorario && !resumen[f].fueraDeRango,
  );
  return conHorario ?? fechas[0] ?? null;
}

export function calcularDisponibilidadTurnosPorModalidad(
  opcionesBase: Omit<OpcionesCalculoDia, "modalidad">,
): DisponibilidadTurnosPorModalidad {
  const online = calcularBloquesDia({ ...opcionesBase, modalidad: "online" });
  const sede = calcularBloquesDia({ ...opcionesBase, modalidad: "sede" });
  const domicilio = calcularBloquesDia({
    ...opcionesBase,
    modalidad: "domicilio",
  });

  return {
    porTurno: {
      manana: {
        online: online.libresPorTurno.manana,
        sede: sede.libresPorTurno.manana,
        domicilio: domicilio.libresPorTurno.manana,
      },
      tarde: {
        online: online.libresPorTurno.tarde,
        sede: sede.libresPorTurno.tarde,
        domicilio: domicilio.libresPorTurno.tarde,
      },
      noche: {
        online: online.libresPorTurno.noche,
        sede: sede.libresPorTurno.noche,
        domicilio: domicilio.libresPorTurno.noche,
      },
    },
    totalPorModalidad: {
      online: online.totalBloquesLibres,
      sede: sede.totalBloquesLibres,
      domicilio: domicilio.totalBloquesLibres,
    },
  };
}

export function validarRangoBloques(
  dia: DiaBloquesDisponibilidad,
  inicioHora: string,
  finHora: string,
  modalidad: ModalidadClase,
  bufferTrasladoMin: number = 30,
): ResultadoRangoBloques {
  const mA = horaAMinutos(inicioHora);
  const mB = horaAMinutos(finHora);
  const startMin = Math.min(mA, mB);
  const endStartMin = Math.max(mA, mB);
  const duracionMin = endStartMin - startMin + PASO_BLOQUE_MIN;

  const minReq = MIN_DURACION_POR_MODALIDAD[modalidad];
  const iniStr = minutosAHora(startMin);
  const finStr = minutosAHora(endStartMin);
  const terminoStr = minutosAHora(endStartMin + PASO_BLOQUE_MIN);

  const bufferMin = modalidad === "domicilio" ? bufferTrasladoMin : 0;
  const inicioAt = `${dia.fecha}T${iniStr}:00${OFFSET_UYT}`;
  const inicioMs = new Date(inicioAt).getTime();
  const finMs = inicioMs + duracionMin * 60_000;
  const finAt = new Date(finMs).toISOString();
  const bloqueInicioAt = new Date(inicioMs - bufferMin * 60_000).toISOString();
  const bloqueFinAt = new Date(finMs + bufferMin * 60_000).toISOString();

  const vacioError = (error: string): ResultadoRangoBloques => ({
    ok: false,
    error,
    inicioHora: iniStr,
    finHora: finStr,
    horaTermino: terminoStr,
    duracionMin,
    bloquesSeleccionados: [],
    docentesComunesIds: [],
    inicioAt,
    finAt,
    bloqueInicioAt,
    bloqueFinAt,
  });

  if (duracionMin < minReq) {
    return vacioError(
      modalidad === "domicilio"
        ? "A domicilio el mínimo obligatorio es 2 horas (4 bloques de 30 min)."
        : "Elegí al menos 1 hora (2 bloques de 30 min).",
    );
  }

  if (duracionMin > MAX_DURACION_MIN) {
    return vacioError("Podés reservar hasta un máximo de 4 horas seguidas.");
  }

  const porMin = new Map(dia.bloques.map((b) => [b.minutosInicio, b]));
  const seleccionados: string[] = [];
  let docentesComunes: string[] | null = null;

  for (let m = startMin; m <= endStartMin; m += PASO_BLOQUE_MIN) {
    const b = porMin.get(m);
    if (!b || !b.disponible) {
      return vacioError(
        `El bloque ${minutosAHora(m)} no está disponible dentro de ese rango.`,
      );
    }
    seleccionados.push(b.hora);
    if (docentesComunes === null) {
      docentesComunes = [...b.docentesLibresIds];
    } else {
      docentesComunes = docentesComunes.filter((id) =>
        b.docentesLibresIds.includes(id),
      );
    }
  }

  if (!docentesComunes || docentesComunes.length === 0) {
    return vacioError(
      "No hay un mismo docente disponible para cubrir todo el rango elegido.",
    );
  }

  return {
    ok: true,
    inicioHora: iniStr,
    finHora: finStr,
    horaTermino: terminoStr,
    duracionMin,
    bloquesSeleccionados: seleccionados,
    docentesComunesIds: docentesComunes,
    inicioAt,
    finAt,
    bloqueInicioAt,
    bloqueFinAt,
  };
}

export function hayConflictoConIntervalos(
  fecha: string,
  hora: string,
  duracionMin: number,
  modalidad: ModalidadClase,
  bufferTrasladoMin: number,
  ocupados: IntervaloOcupado[],
): boolean {
  const bufferMin = modalidad === "domicilio" ? bufferTrasladoMin : 0;
  const inicioMs = new Date(`${fecha}T${hora}:00${OFFSET_UYT}`).getTime();
  const finMs = inicioMs + duracionMin * 60_000;
  const bloqueIniMs = inicioMs - bufferMin * 60_000;
  const bloqueFinMs = finMs + bufferMin * 60_000;

  return ocupados.some((o) =>
    solapa(
      bloqueIniMs,
      bloqueFinMs,
      new Date(o.inicio_at).getTime(),
      new Date(o.fin_at).getTime(),
    ),
  );
}
