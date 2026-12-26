import { LOCALE_UY, ZONA_HORARIA } from "./time";

export type ModalidadClase = "online" | "sede" | "domicilio";
export type DuracionMin = 60 | 90 | 120;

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

export type SlotMotivo =
  | "ocupado"
  | "pasado"
  | "fuera_rango"
  | "alumno_ocupado"
  | "feriado";

export interface SlotHorario {
  hora: string;
  inicioAt: string;
  finAt: string;
  bloqueInicioAt: string;
  bloqueFinAt: string;
  disponible: boolean;
  motivo?: SlotMotivo;
  docentesLibresIds: string[];
}

export interface DiaDisponibilidad {
  fecha: string;
  esFeriado: boolean;
  feriadoNombre: string | null;
  fueraDeRango: boolean;
  tieneBloqueHorario: boolean;
  totalLibres: number;
  slots: SlotHorario[];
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
  duracionMin: DuracionMin;
  bufferTrasladoMin: number;
  docenteId?: string | null;
  misOcupados?: IntervaloOcupado[];
  alumnoId?: string | null;
  ahoraMs?: number;
  leadTimeMin?: number;
  maxDiasFuturo?: number;
  pasoMin?: number;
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

export function horaAMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function minutosAHora(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function diaSemanaIsoDeFecha(fecha: string): number {
  const day = parseFechaUTC(fecha).getUTCDay(); // 0 = domingo ... 6 = sábado
  return day === 0 ? 7 : day; // 1 = lunes ... 7 = domingo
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

export function calcularSlotsDia(opciones: OpcionesCalculoDia): DiaDisponibilidad {
  const {
    fecha,
    disponibilidad,
    ocupados,
    feriados,
    modalidad,
    duracionMin,
    bufferTrasladoMin,
    docenteId = null,
    misOcupados = [],
    alumnoId = null,
    ahoraMs = Date.now(),
    leadTimeMin = 30,
    maxDiasFuturo = 90,
    pasoMin = 30,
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
  const maxInicioMs = ahoraMs + maxDiasFuturo * 86_400_000;
  const fueraDeRango = finDiaMs < minInicioMs || inicioDiaMs > maxInicioMs;

  if (bloquesDelDia.length === 0) {
    return {
      fecha,
      esFeriado,
      feriadoNombre: feriado?.nombre ?? null,
      fueraDeRango,
      tieneBloqueHorario: false,
      totalLibres: 0,
      slots: [],
    };
  }

  if (esFeriado) {
    return {
      fecha,
      esFeriado: true,
      feriadoNombre: feriado?.nombre ?? null,
      fueraDeRango,
      tieneBloqueHorario: true,
      totalLibres: 0,
      slots: [],
    };
  }

  const iniciosCandidatos = new Set<number>();
  for (const bloque of bloquesDelDia) {
    const bIni = horaAMinutos(bloque.hora_inicio);
    const bFin = horaAMinutos(bloque.hora_fin);
    for (let m = bIni; m + duracionMin <= bFin; m += pasoMin) {
      iniciosCandidatos.add(m);
    }
  }

  const minutosOrdenados = [...iniciosCandidatos].sort((a, b) => a - b);
  const bufferMin = modalidad === "domicilio" ? bufferTrasladoMin : 0;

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

  const slots: SlotHorario[] = [];

  for (const startMin of minutosOrdenados) {
    const endMin = startMin + duracionMin;
    const hora = minutosAHora(startMin);
    const inicioAt = `${fecha}T${hora}:00${OFFSET_UYT}`;
    const inicioMs = new Date(inicioAt).getTime();
    const finMs = inicioMs + duracionMin * 60_000;
    const bloqueIniMs = inicioMs - bufferMin * 60_000;
    const bloqueFinMs = finMs + bufferMin * 60_000;
    const finAt = new Date(finMs).toISOString();
    const bloqueInicioAt = new Date(bloqueIniMs).toISOString();
    const bloqueFinAt = new Date(bloqueFinMs).toISOString();

    const docentesQueCubren = Array.from(
      new Set(
        bloquesDelDia
          .filter(
            (b) =>
              horaAMinutos(b.hora_inicio) <= startMin &&
              horaAMinutos(b.hora_fin) >= endMin,
          )
          .map((b) => b.docente_id),
      ),
    );

    const ocupadoGlobal = ocupadosParsed.some(
      (o) => o.docente_id === null && solapa(bloqueIniMs, bloqueFinMs, o.ini, o.fin),
    );

    const docentesLibresIds = ocupadoGlobal
      ? []
      : docentesQueCubren.filter(
          (dId) =>
            !ocupadosParsed.some(
              (o) => o.docente_id === dId && solapa(bloqueIniMs, bloqueFinMs, o.ini, o.fin),
            ),
        );

    const alumnoOcupado = misOcupadosParsed.some((o) =>
      solapa(inicioMs, finMs, o.ini, o.fin),
    );

    let motivo: SlotMotivo | undefined;
    if (inicioMs < minInicioMs) {
      motivo = "pasado";
    } else if (inicioMs > maxInicioMs) {
      motivo = "fuera_rango";
    } else if (alumnoOcupado) {
      motivo = "alumno_ocupado";
    } else if (docentesLibresIds.length === 0) {
      motivo = "ocupado";
    }

    slots.push({
      hora,
      inicioAt,
      finAt,
      bloqueInicioAt,
      bloqueFinAt,
      disponible: motivo === undefined && docentesLibresIds.length > 0,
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
    totalLibres: slots.filter((s) => s.disponible).length,
    slots,
  };
}

export function calcularResumenMes(
  anio: number,
  mes: number,
  opcionesBase: Omit<OpcionesCalculoDia, "fecha">,
): Record<string, DiaDisponibilidad> {
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const mapa: Record<string, DiaDisponibilidad> = {};

  for (let d = 1; d <= ultimoDia; d++) {
    const fecha = `${anio}-${pad2(mes)}-${pad2(d)}`;
    mapa[fecha] = calcularSlotsDia({ ...opcionesBase, fecha });
  }

  return mapa;
}

export function encontrarPrimerDiaDisponible(
  resumen: Record<string, DiaDisponibilidad>,
  fechaPreferida?: string | null,
): string | null {
  if (fechaPreferida && resumen[fechaPreferida]) {
    return fechaPreferida;
  }

  const fechas = Object.keys(resumen).sort();
  const conLibres = fechas.find((f) => resumen[f].totalLibres > 0);
  if (conLibres) return conLibres;

  const conHorario = fechas.find(
    (f) => resumen[f].tieneBloqueHorario && !resumen[f].fueraDeRango,
  );
  return conHorario ?? fechas[0] ?? null;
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
    solapa(bloqueIniMs, bloqueFinMs, new Date(o.inicio_at).getTime(), new Date(o.fin_at).getTime()),
  );
}
