export const ZONA_HORARIA = "America/Montevideo";
export const LOCALE_UY = "es-UY";
export const MINUTOS_CANCELACION_DEFAULT = 60;

const formatterFechaHora = new Intl.DateTimeFormat(LOCALE_UY, {
  timeZone: ZONA_HORARIA,
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const formatterHora = new Intl.DateTimeFormat(LOCALE_UY, {
  timeZone: ZONA_HORARIA,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const formatterFecha = new Intl.DateTimeFormat(LOCALE_UY, {
  timeZone: ZONA_HORARIA,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function formatearFechaHoraUY(iso: string | Date): string {
  const fecha = iso instanceof Date ? iso : new Date(iso);
  return formatterFechaHora.format(fecha);
}

export function formatearHoraUY(iso: string | Date): string {
  const fecha = iso instanceof Date ? iso : new Date(iso);
  return formatterHora.format(fecha);
}

export function formatearFechaUY(iso: string | Date): string {
  const fecha = iso instanceof Date ? iso : new Date(iso);
  return formatterFecha.format(fecha);
}

export function fechaHaceHorasIso(horas: number): string {
  return new Date(Date.now() - horas * 3_600_000).toISOString();
}

export interface EvaluacionCancelacion {
  minutosRestantes: number;
  dentroDeTermino: boolean;
  yaIniciada: boolean;
}

/**
 * Vista previa en cliente/UI de la regla de corte de cancelación.
 * La decisión definitiva y autoritativa siempre la ejecuta el servidor en PostgreSQL.
 */
export function evaluarVentanaCancelacion(
  inicioIso: string | Date,
  ahoraMs: number = Date.now(),
  minutosCorte: number = MINUTOS_CANCELACION_DEFAULT,
): EvaluacionCancelacion {
  const inicioMs =
    inicioIso instanceof Date ? inicioIso.getTime() : new Date(inicioIso).getTime();
  const diffMs = inicioMs - ahoraMs;
  const yaIniciada = diffMs <= 0;
  const minutosRestantes = Math.floor(diffMs / 60_000);
  const dentroDeTermino = !yaIniciada && diffMs >= minutosCorte * 60_000;

  return {
    minutosRestantes,
    dentroDeTermino,
    yaIniciada,
  };
}
