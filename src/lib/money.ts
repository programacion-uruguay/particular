import { LOCALE_UY } from "./time";

export const MONEDA_BASE = "UYU";

const formatterUYU = new Intl.NumberFormat(LOCALE_UY, {
  style: "currency",
  currency: MONEDA_BASE,
  maximumFractionDigits: 0,
});

const formatterHoras = new Intl.NumberFormat(LOCALE_UY, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatearUYU(monto: number): string {
  return formatterUYU.format(monto);
}

export function formatearHoras(horas: number): string {
  return `${formatterHoras.format(horas)} h`;
}
