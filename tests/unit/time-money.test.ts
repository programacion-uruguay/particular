import { describe, expect, it } from "vitest";
import {
  ZONA_HORARIA,
  evaluarVentanaCancelacion,
  formatearFechaUY,
  formatearHoraUY,
} from "../../src/lib/time";
import { formatearHoras, formatearUYU } from "../../src/lib/money";

describe("time.ts (America/Montevideo)", () => {
  it("usa la zona horaria oficial de Uruguay", () => {
    expect(ZONA_HORARIA).toBe("America/Montevideo");
  });

  it("convierte UTC a hora local de Montevideo (-03:00)", () => {
    // 2026-12-24 21:30 UTC === 2026-12-24 18:30 UYT
    expect(formatearHoraUY("2026-12-24T21:30:00Z")).toBe("18:30");
    // 2026-12-25 01:15 UTC === 2026-12-24 22:15 UYT (cruce de medianoche)
    expect(formatearHoraUY("2026-12-25T01:15:00Z")).toBe("22:15");
    expect(formatearFechaUY("2026-12-25T01:15:00Z")).toContain("24/12/2026");
  });

  it("evalúa correctamente el límite exacto de 60 minutos", () => {
    const ahora = new Date("2026-12-24T15:00:00Z").getTime();

    const en61 = evaluarVentanaCancelacion("2026-12-24T16:01:00Z", ahora, 60);
    expect(en61.dentroDeTermino).toBe(true);
    expect(en61.yaIniciada).toBe(false);
    expect(en61.minutosRestantes).toBe(61);

    const en60 = evaluarVentanaCancelacion("2026-12-24T16:00:00Z", ahora, 60);
    expect(en60.dentroDeTermino).toBe(true);
    expect(en60.yaIniciada).toBe(false);
    expect(en60.minutosRestantes).toBe(60);

    const en59 = evaluarVentanaCancelacion("2026-12-24T15:59:59Z", ahora, 60);
    expect(en59.dentroDeTermino).toBe(false);
    expect(en59.yaIniciada).toBe(false);
    expect(en59.minutosRestantes).toBe(59);
  });

  it("detecta clases ya iniciadas", () => {
    const ahora = new Date("2026-12-24T15:00:00Z").getTime();
    const res = evaluarVentanaCancelacion("2026-12-24T15:00:00Z", ahora, 60);
    expect(res.yaIniciada).toBe(true);
    expect(res.dentroDeTermino).toBe(false);
  });
});

describe("money.ts (UYU y horas)", () => {
  it("formatea montos en pesos uruguayos", () => {
    const formateado = formatearUYU(3200);
    expect(formateado).toMatch(/3[.\s]?200/);
  });

  it("formatea horas con coma decimal es-UY", () => {
    expect(formatearHoras(6.5)).toBe("6,5 h");
    expect(formatearHoras(1)).toBe("1 h");
    expect(formatearHoras(0)).toBe("0 h");
  });
});
