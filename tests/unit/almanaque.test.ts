import { describe, expect, it } from "vitest";
import {
  calcularResumenMes,
  calcularSlotsDia,
  construirGrillaMensual,
  encontrarPrimerDiaDisponible,
  esFechaISO,
  etiquetaMesUY,
  hayConflictoConIntervalos,
  rangoMesISO,
  sumarMeses,
  type DisponibilidadBloque,
} from "../../src/lib/almanaque";

const DOCENTE_A = "aaaaaaaa-0000-4000-8000-000000000002";
const DOCENTE_B = "aaaaaaaa-0000-4000-8000-000000000003";

const dispBase: DisponibilidadBloque[] = [
  {
    docente_id: DOCENTE_A,
    dia_semana: 1, // lunes
    hora_inicio: "15:00",
    hora_fin: "21:00",
    modalidades: ["online", "sede", "domicilio"],
  },
];

// Lunes 2027-01-11 10:00 UYT
const AHORA_MS = new Date("2027-01-11T10:00:00-03:00").getTime();

describe("almanaque.ts (utilidades de calendario)", () => {
  it("valida fechas ISO y genera rango de mes correcto", () => {
    expect(esFechaISO("2027-02-28")).toBe(true);
    expect(esFechaISO("2027-02-30")).toBe(false);
    expect(esFechaISO("2027-13-01")).toBe(false);
    expect(rangoMesISO(2027, 2)).toEqual({
      desde: "2027-02-01",
      hasta: "2027-02-28",
    });
    expect(sumarMeses(2026, 12, 1)).toEqual({ anio: 2027, mes: 1 });
    expect(sumarMeses(2027, 1, -1)).toEqual({ anio: 2026, mes: 12 });
    expect(etiquetaMesUY(2027, 1).toLowerCase()).toContain("enero");
  });

  it("construye grilla mensual empezando en lunes (L M X J V S D)", () => {
    // 2027-01-01 es viernes (diaSemanaIso = 5) -> 4 días de relleno de diciembre
    const grilla = construirGrillaMensual(2027, 1);
    expect(grilla.length % 7).toBe(0);
    expect(grilla[0].diaSemanaIso).toBe(1);
    expect(grilla[0].fecha).toBe("2026-12-28");
    expect(grilla[0].enMes).toBe(false);
    expect(grilla[4].fecha).toBe("2027-01-01");
    expect(grilla[4].enMes).toBe(true);
    expect(grilla[grilla.length - 1].diaSemanaIso).toBe(7);
  });
});

describe("almanaque.ts (cálculo de slots y buffers)", () => {
  it("genera franjas de 30 min para 60, 90 y 120 min", () => {
    const res60 = calcularSlotsDia({
      fecha: "2027-01-11",
      disponibilidad: dispBase,
      ocupados: [],
      feriados: [],
      modalidad: "online",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    // 15:00 a 20:00 inclusive cada 30 min = 11 slots
    expect(res60.totalLibres).toBe(11);
    expect(res60.slots[0].hora).toBe("15:00");
    expect(res60.slots[res60.slots.length - 1].hora).toBe("20:00");

    const res120 = calcularSlotsDia({
      fecha: "2027-01-11",
      disponibilidad: dispBase,
      ocupados: [],
      feriados: [],
      modalidad: "online",
      duracionMin: 120,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    // 15:00 a 19:00 inclusive cada 30 min = 9 slots
    expect(res120.totalLibres).toBe(9);
    expect(res120.slots[res120.slots.length - 1].hora).toBe("19:00");
  });

  it("aplica buffer bidireccional de ±30 min en modalidad domicilio", () => {
    // Ya existe clase online de 17:00 a 18:00
    const ocupados = [
      {
        docente_id: DOCENTE_A,
        inicio_at: "2027-01-11T17:00:00-03:00",
        fin_at: "2027-01-11T18:00:00-03:00",
      },
    ];

    const resDomicilio = calcularSlotsDia({
      fecha: "2027-01-11",
      disponibilidad: dispBase,
      ocupados,
      feriados: [],
      modalidad: "domicilio",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });

    const porHora = new Map(resDomicilio.slots.map((s) => [s.hora, s]));
    // 15:30-16:30 (+30 buffer = 17:00) -> borde exacto libre [)
    expect(porHora.get("15:30")?.disponible).toBe(true);
    // 16:00-17:00 (+30 buffer = 17:30) -> choca
    expect(porHora.get("16:00")?.disponible).toBe(false);
    // 18:00-19:00 (-30 buffer = 17:30) -> choca
    expect(porHora.get("18:00")?.disponible).toBe(false);
    // 18:30-19:30 (-30 buffer = 18:00) -> borde exacto libre [)
    expect(porHora.get("18:30")?.disponible).toBe(true);

    expect(
      hayConflictoConIntervalos("2027-01-11", "18:00", 60, "domicilio", 30, ocupados),
    ).toBe(true);
    expect(
      hayConflictoConIntervalos("2027-01-11", "18:00", 60, "online", 30, ocupados),
    ).toBe(false);
  });

  it("bloquea feriados, horarios pasados, fuera de rango y bloqueos globales externos", () => {
    const feriado = calcularSlotsDia({
      fecha: "2027-01-11",
      disponibilidad: dispBase,
      ocupados: [],
      feriados: [{ fecha: "2027-01-11", nombre: "Feriado test" }],
      modalidad: "online",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    expect(feriado.esFeriado).toBe(true);
    expect(feriado.totalLibres).toBe(0);

    // Mismo día a las 15:10 UYT: 15:00 y 15:30 están dentro del lead time de 30 min
    const tarde = calcularSlotsDia({
      fecha: "2027-01-11",
      disponibilidad: dispBase,
      ocupados: [],
      feriados: [],
      modalidad: "online",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: new Date("2027-01-11T15:10:00-03:00").getTime(),
    });
    expect(tarde.slots.find((s) => s.hora === "15:00")?.motivo).toBe("pasado");
    expect(tarde.slots.find((s) => s.hora === "15:30")?.motivo).toBe("pasado");
    expect(tarde.slots.find((s) => s.hora === "16:00")?.disponible).toBe(true);

    // Bloqueo externo Google Calendar (docente_id: null) bloquea a todos los docentes
    const externo = calcularSlotsDia({
      fecha: "2027-01-11",
      disponibilidad: [
        ...dispBase,
        {
          docente_id: DOCENTE_B,
          dia_semana: 1,
          hora_inicio: "15:00",
          hora_fin: "21:00",
          modalidades: ["online"],
        },
      ],
      ocupados: [
        {
          docente_id: null,
          inicio_at: "2027-01-11T17:00:00-03:00",
          fin_at: "2027-01-11T18:00:00-03:00",
        },
      ],
      feriados: [],
      modalidad: "online",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    expect(externo.slots.find((s) => s.hora === "17:00")?.disponible).toBe(false);
    expect(externo.slots.find((s) => s.hora === "17:00")?.motivo).toBe("ocupado");

    // Más de 90 días hacia adelante
    const lejano = calcularSlotsDia({
      fecha: "2027-05-03",
      disponibilidad: dispBase,
      ocupados: [],
      feriados: [],
      modalidad: "online",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    expect(lejano.fueraDeRango).toBe(true);
    expect(lejano.totalLibres).toBe(0);
  });

  it("marca alumno_ocupado y permite multi-docente cuando uno está libre", () => {
    const multi = calcularSlotsDia({
      fecha: "2027-01-11",
      disponibilidad: [
        ...dispBase,
        {
          docente_id: DOCENTE_B,
          dia_semana: 1,
          hora_inicio: "15:00",
          hora_fin: "21:00",
          modalidades: ["online"],
        },
      ],
      ocupados: [
        {
          docente_id: DOCENTE_A,
          inicio_at: "2027-01-11T17:00:00-03:00",
          fin_at: "2027-01-11T18:00:00-03:00",
        },
      ],
      misOcupados: [
        {
          docente_id: null,
          alumno_id: "al-1",
          inicio_at: "2027-01-11T19:00:00-03:00",
          fin_at: "2027-01-11T20:00:00-03:00",
        },
      ],
      alumnoId: "al-1",
      feriados: [],
      modalidad: "online",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });

    const s17 = multi.slots.find((s) => s.hora === "17:00");
    expect(s17?.disponible).toBe(true);
    expect(s17?.docentesLibresIds).toEqual([DOCENTE_B]);

    const s19 = multi.slots.find((s) => s.hora === "19:00");
    expect(s19?.disponible).toBe(false);
    expect(s19?.motivo).toBe("alumno_ocupado");
  });

  it("calcula resumen mensual y encuentra primer día disponible", () => {
    const resumen = calcularResumenMes(2027, 1, {
      disponibilidad: dispBase,
      ocupados: [],
      feriados: [{ fecha: "2027-01-11", nombre: "Feriado" }],
      modalidad: "online",
      duracionMin: 60,
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });

    expect(resumen["2027-01-11"].esFeriado).toBe(true);
    expect(resumen["2027-01-18"].totalLibres).toBe(11);
    expect(encontrarPrimerDiaDisponible(resumen)).toBe("2027-01-18");
    expect(encontrarPrimerDiaDisponible(resumen, "2027-01-25")).toBe("2027-01-25");
  });
});
