import { describe, expect, it } from "vitest";
import {
  calcularBloquesDia,
  calcularCostoClaseUYU,
  calcularDisponibilidadTurnosPorModalidad,
  calcularResumenMesBloques,
  construirGrillaMensual,
  encontrarPrimerDiaConBloques,
  esDomingoFecha,
  esDuracionValida,
  esFechaISO,
  etiquetaMesUY,
  formatearDuracionCorta,
  hayConflictoConIntervalos,
  maxFechaReservaISO,
  rangoMesISO,
  sumarMeses,
  turnoDeMinutos,
  validarRangoBloques,
  type DisponibilidadBloque,
} from "../../src/lib/almanaque";

const DOCENTE_A = "aaaaaaaa-0000-4000-8000-000000000002";
const DOCENTE_B = "aaaaaaaa-0000-4000-8000-000000000003";

// Sábado 2027-01-02: 07:00-23:00 Zoom/Domicilio, 08:00-12:00 En casa (Sede)
const dispSabado: DisponibilidadBloque[] = [
  {
    docente_id: DOCENTE_A,
    dia_semana: 6,
    hora_inicio: "07:00",
    hora_fin: "23:00",
    modalidades: ["online", "domicilio"],
  },
  {
    docente_id: DOCENTE_A,
    dia_semana: 6,
    hora_inicio: "08:00",
    hora_fin: "12:00",
    modalidades: ["sede"],
  },
];

// Viernes 2027-01-01 10:00 UYT
const AHORA_MS = new Date("2027-01-01T10:00:00-03:00").getTime();

describe("almanaque.ts (calendario y turnos)", () => {
  it("valida fechas, duraciones y clasificación de turnos", () => {
    expect(esFechaISO("2027-02-28")).toBe(true);
    expect(esFechaISO("2027-02-30")).toBe(false);
    expect(rangoMesISO(2027, 2)).toEqual({
      desde: "2027-02-01",
      hasta: "2027-02-28",
    });
    expect(sumarMeses(2026, 12, 1)).toEqual({ anio: 2027, mes: 1 });
    expect(etiquetaMesUY(2027, 1).toLowerCase()).toContain("enero");

    expect(turnoDeMinutos(7 * 60)).toBe("manana");
    expect(turnoDeMinutos(11 * 60 + 30)).toBe("manana");
    expect(turnoDeMinutos(12 * 60)).toBe("tarde");
    expect(turnoDeMinutos(17 * 60 + 30)).toBe("tarde");
    expect(turnoDeMinutos(18 * 60)).toBe("noche");
    expect(turnoDeMinutos(22 * 60 + 30)).toBe("noche");

    expect(esDuracionValida(60, "online")).toBe(true);
    expect(esDuracionValida(90, "sede")).toBe(true);
    expect(esDuracionValida(150, "online")).toBe(true);
    expect(esDuracionValida(240, "domicilio")).toBe(true);
    expect(esDuracionValida(60, "domicilio")).toBe(false);
    expect(esDuracionValida(90, "domicilio")).toBe(false);
    expect(esDuracionValida(120, "domicilio")).toBe(true);
    expect(esDuracionValida(270, "online")).toBe(false);
    expect(esDuracionValida(75, "online")).toBe(false);
    expect(formatearDuracionCorta(90)).toBe("1,5 h");
    expect(formatearDuracionCorta(120)).toBe("2 h");
  });

  it("construye grilla mensual empezando en lunes", () => {
    const grilla = construirGrillaMensual(2027, 1);
    expect(grilla.length % 7).toBe(0);
    expect(grilla[0].diaSemanaIso).toBe(1);
    expect(grilla[4].fecha).toBe("2027-01-01");
  });

  it("calcula tarifas L-S ($500 Zoom, $600 En casa, $750 Domicilio), +50% domingos y límite de 1 mes", () => {
    // Lunes 2027-01-04
    expect(esDomingoFecha("2027-01-04")).toBe(false);
    expect(calcularCostoClaseUYU("2027-01-04", "online", 90)).toMatchObject({
      tarifaHoraFinal: 500,
      recargoDomingoPct: 0,
      totalUYU: 750,
    });
    expect(calcularCostoClaseUYU("2027-01-04", "sede", 60)).toMatchObject({
      tarifaHoraFinal: 600,
      totalUYU: 600,
    });
    expect(calcularCostoClaseUYU("2027-01-04", "domicilio", 120)).toMatchObject({
      tarifaHoraFinal: 750,
      totalUYU: 1500,
    });

    // Domingo 2027-01-03 (+50%)
    expect(esDomingoFecha("2027-01-03")).toBe(true);
    expect(calcularCostoClaseUYU("2027-01-03", "online", 60)).toMatchObject({
      tarifaHoraFinal: 750,
      recargoDomingoPct: 50,
      totalUYU: 750,
    });
    expect(calcularCostoClaseUYU("2027-01-03", "domicilio", 120)).toMatchObject({
      tarifaHoraFinal: 1125,
      recargoDomingoPct: 50,
      totalUYU: 2250,
    });

    // 1 mes más desde 2027-01-01 -> hasta 2027-02-28
    expect(maxFechaReservaISO(AHORA_MS)).toBe("2027-02-28");
  });
});

describe("almanaque.ts (sábado, turnos y bloques de 30m)", () => {
  it("calcula disponibilidad exacta por turno y modalidad el sábado", () => {
    const resumen = calcularDisponibilidadTurnosPorModalidad({
      fecha: "2027-01-02",
      disponibilidad: dispSabado,
      ocupados: [],
      feriados: [],
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });

    // Mañana 07:00-12:00 = 10 bloques de 30m para online/domicilio; 08:00-12:00 = 8 bloques sede
    expect(resumen.porTurno.manana).toEqual({
      online: 10,
      sede: 8,
      domicilio: 10,
    });
    // Tarde 12:00-18:00 = 12 bloques online/domicilio; 0 sede
    expect(resumen.porTurno.tarde).toEqual({
      online: 12,
      sede: 0,
      domicilio: 12,
    });
    // Noche 18:00-23:00 = 10 bloques online/domicilio; 0 sede
    expect(resumen.porTurno.noche).toEqual({
      online: 10,
      sede: 0,
      domicilio: 10,
    });
    expect(resumen.totalPorModalidad).toEqual({
      online: 32,
      sede: 8,
      domicilio: 32,
    });
  });

  it("valida horario L-S 07:00–23:00 (Zoom/Domicilio) y L-V 07:00–12:00 (En casa), incluyendo 07:00 AM domicilio", () => {
    const dispSemana: DisponibilidadBloque[] = [
      ...[1, 2, 3, 4, 5, 6].map((dia) => ({
        docente_id: DOCENTE_A,
        dia_semana: dia,
        hora_inicio: "07:00",
        hora_fin: "23:00",
        modalidades: ["online", "domicilio"] as ("online" | "domicilio")[],
      })),
      ...[1, 2, 3, 4, 5].map((dia) => ({
        docente_id: DOCENTE_A,
        dia_semana: dia,
        hora_inicio: "07:00",
        hora_fin: "12:00",
        modalidades: ["sede"] as "sede"[],
      })),
    ];

    // Lunes 2027-01-04
    const lunes = calcularDisponibilidadTurnosPorModalidad({
      fecha: "2027-01-04",
      disponibilidad: dispSemana,
      ocupados: [],
      feriados: [],
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    expect(lunes.porTurno.manana).toEqual({ online: 10, sede: 10, domicilio: 10 });
    expect(lunes.porTurno.tarde).toEqual({ online: 12, sede: 0, domicilio: 12 });
    expect(lunes.porTurno.noche).toEqual({ online: 10, sede: 0, domicilio: 10 });

    // Sábado 2027-01-02: En casa 0 en todos los turnos; Zoom/Domicilio 32 bloques desde 07:00
    const sabado = calcularDisponibilidadTurnosPorModalidad({
      fecha: "2027-01-02",
      disponibilidad: dispSemana,
      ocupados: [],
      feriados: [],
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    expect(sabado.totalPorModalidad).toEqual({
      online: 32,
      sede: 0,
      domicilio: 32,
    });

    // Domicilio 07:00 AM en lunes (07:00-09:00, buffer 06:30-09:30) y sábado
    for (const fecha of ["2027-01-04", "2027-01-02"]) {
      const diaDom = calcularBloquesDia({
        fecha,
        disponibilidad: dispSemana,
        ocupados: [],
        feriados: [],
        modalidad: "domicilio",
        bufferTrasladoMin: 30,
        ahoraMs: AHORA_MS,
      });
      const rango = validarRangoBloques(diaDom, "07:00", "08:30", "domicilio", 30);
      expect(rango.ok).toBe(true);
      expect(rango.duracionMin).toBe(120);
      expect(rango.horaTermino).toBe("09:00");
      expect(rango.bloquesSeleccionados).toEqual(["07:00", "07:30", "08:00", "08:30"]);
    }
  });

  it("aplica buffer ±30m y mínimo obligatorio de 2 h (4 bloques) en domicilio", () => {
    // Clase online de 19:00 a 20:00 -> en domicilio bloquea 18:30 (traslado) y 20:00 (traslado)
    // Además, de 17:00 a 18:30 quedan solo 3 bloques (90 min) -> insuficiente para domicilio (mín. 2 h)!
    const ocupados = [
      {
        docente_id: DOCENTE_A,
        inicio_at: "2027-01-02T19:00:00-03:00",
        fin_at: "2027-01-02T20:00:00-03:00",
      },
      {
        docente_id: DOCENTE_A,
        inicio_at: "2027-01-02T15:30:00-03:00",
        fin_at: "2027-01-02T16:30:00-03:00",
      },
    ];

    const diaDom = calcularBloquesDia({
      fecha: "2027-01-02",
      disponibilidad: dispSabado,
      ocupados,
      feriados: [],
      modalidad: "domicilio",
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });

    const byHora = new Map(diaDom.bloques.map((b) => [b.hora, b]));
    // 16:30 bloqueado por traslado posterior de la clase 15:30-16:30
    expect(byHora.get("16:30")?.motivo).toBe("traslado");
    // 18:30 bloqueado por traslado previo de la clase 19:00-20:00
    expect(byHora.get("18:30")?.motivo).toBe("traslado");
    // 17:00, 17:30, 18:00 son solo 3 bloques (1,5 h) -> insuficientes para domicilio!
    expect(byHora.get("17:00")?.motivo).toBe("insuficiente");
    expect(byHora.get("17:30")?.motivo).toBe("insuficiente");
    expect(byHora.get("18:00")?.motivo).toBe("insuficiente");
    // 20:00 bloqueado por traslado posterior
    expect(byHora.get("20:00")?.motivo).toBe("traslado");
    // 20:30..22:30 son 5 bloques (2,5 h) -> disponibles!
    expect(byHora.get("20:30")?.disponible).toBe(true);
    expect(byHora.get("22:30")?.disponible).toBe(true);

    expect(
      hayConflictoConIntervalos("2027-01-02", "20:00", 120, "domicilio", 30, ocupados),
    ).toBe(true);
  });

  it("valida selección por inicio y fin rellenando bloques internos automáticamente", () => {
    const diaDom = calcularBloquesDia({
      fecha: "2027-01-02",
      disponibilidad: dispSabado,
      ocupados: [],
      feriados: [],
      modalidad: "domicilio",
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });

    // Ejemplo del usuario: 18:00 a 19:30 -> 4 bloques = 2 h (18:00–20:00)
    const rangoOk = validarRangoBloques(diaDom, "18:00", "19:30", "domicilio", 30);
    expect(rangoOk.ok).toBe(true);
    expect(rangoOk.duracionMin).toBe(120);
    expect(rangoOk.horaTermino).toBe("20:00");
    expect(rangoOk.bloquesSeleccionados).toEqual([
      "18:00",
      "18:30",
      "19:00",
      "19:30",
    ]);

    // Orden inverso también se normaliza
    const rangoInv = validarRangoBloques(diaDom, "19:30", "18:00", "domicilio", 30);
    expect(rangoInv.ok).toBe(true);
    expect(rangoInv.bloquesSeleccionados).toEqual([
      "18:00",
      "18:30",
      "19:00",
      "19:30",
    ]);

    // Menos de 2 h rechazado en domicilio
    const rangoCorto = validarRangoBloques(diaDom, "18:00", "19:00", "domicilio", 30);
    expect(rangoCorto.ok).toBe(false);
    expect(rangoCorto.error).toContain("2 horas");

    // Más de 4 h rechazado
    const rangoLargo = validarRangoBloques(diaDom, "18:00", "22:00", "domicilio", 30);
    expect(rangoLargo.ok).toBe(false);

    // Cruce de hueco ocupado rechazado
    const diaConHueco = calcularBloquesDia({
      fecha: "2027-01-02",
      disponibilidad: dispSabado,
      ocupados: [
        {
          docente_id: DOCENTE_A,
          inicio_at: "2027-01-02T19:00:00-03:00",
          fin_at: "2027-01-02T19:30:00-03:00",
        },
      ],
      feriados: [],
      modalidad: "online",
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    const rangoHueco = validarRangoBloques(
      diaConHueco,
      "18:00",
      "20:00",
      "online",
      30,
    );
    expect(rangoHueco.ok).toBe(false);
  });

  it("maneja multi-docente, feriados y resumen mensual", () => {
    const multi = calcularBloquesDia({
      fecha: "2027-01-02",
      disponibilidad: [
        ...dispSabado,
        {
          docente_id: DOCENTE_B,
          dia_semana: 6,
          hora_inicio: "18:00",
          hora_fin: "22:00",
          modalidades: ["online"],
        },
      ],
      ocupados: [
        {
          docente_id: DOCENTE_A,
          inicio_at: "2027-01-02T18:00:00-03:00",
          fin_at: "2027-01-02T20:00:00-03:00",
        },
      ],
      feriados: [],
      modalidad: "online",
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    expect(multi.bloques.find((b) => b.hora === "18:30")?.docentesLibresIds).toEqual([
      DOCENTE_B,
    ]);

    const resumen = calcularResumenMesBloques(2027, 1, {
      disponibilidad: dispSabado,
      ocupados: [],
      feriados: [{ fecha: "2027-01-02", nombre: "Feriado" }],
      modalidad: "online",
      bufferTrasladoMin: 30,
      ahoraMs: AHORA_MS,
    });
    expect(resumen["2027-01-02"].esFeriado).toBe(true);
    expect(encontrarPrimerDiaConBloques(resumen)).toBe("2027-01-09");
  });
});
