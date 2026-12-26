import { describe, expect, it } from "vitest";
import {
  INSTITUTOS_URUGUAY,
  OTRA_CARRERA_ID,
  OTRO_INSTITUTO_ID,
  obtenerCursosPorSeleccion,
  parsearCursosGuardados,
  resolverSeleccionInicial,
} from "../../src/lib/catalogos/uruguay-educacion";

describe("uruguay-educacion.ts", () => {
  it("incluye institutos principales de Uruguay con carreras y cursos", () => {
    expect(INSTITUTOS_URUGUAY.length).toBeGreaterThanOrEqual(8);
    for (const inst of INSTITUTOS_URUGUAY) {
      expect(inst.carreras.length).toBeGreaterThan(0);
      for (const car of inst.carreras) {
        expect(car.cursos.length).toBeGreaterThan(0);
      }
    }
  });

  it("filtra cursos según instituto y carrera seleccionados", () => {
    const cursosFing = obtenerCursosPorSeleccion("udelar-fing", "fing-ic");
    expect(cursosFing).toContain("Programación 1 (P1)");
    expect(cursosFing).toContain("Matemática Discreta 1");

    const cursosOtro = obtenerCursosPorSeleccion(OTRO_INSTITUTO_ID, OTRA_CARRERA_ID);
    expect(cursosOtro.length).toBeGreaterThan(0);
  });

  it("parsea múltiples cursos guardados y resuelve selección inicial", () => {
    expect(parsearCursosGuardados("Programación 1 (P1), Cálculo DIV / 1")).toEqual([
      "Programación 1 (P1)",
      "Cálculo DIV / 1",
    ]);

    const sel = resolverSeleccionInicial(
      "UDELAR · Facultad de Ingeniería (FING)",
      "Ingeniería en Computación",
    );
    expect(sel.institutoId).toBe("udelar-fing");
    expect(sel.carreraId).toBe("fing-ic");
  });
});
