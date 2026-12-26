import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { construirPayloadAppsScript } from "../../src/lib/zoom-apps-script";

describe("zoom-apps-script.ts (construirPayloadAppsScript)", () => {
  it("arma payload de Zoom sin enviar dirección física y usando carlosalesanchez@gmail.com", () => {
    const payload = construirPayloadAppsScript({
      modalidad: "online",
      inicioAt: "2027-01-04T21:00:00Z", // 18:00 UYT
      duracionMin: 60,
      studentName: "Sofía Gómez",
      studentEmail: "sofia@profe.dev",
      studentAddress: "DIRECCION_PRIVADA_1234",
      subject: "Algoritmos",
    });

    expect(payload.source).toBe("particular-portal");
    expect(payload.modalidadKey).toBe("online");
    expect(payload.modality).toBe("Online (Zoom)");
    expect(payload.localStartNoTz).toBe("2027-01-04T18:00:00");
    expect(payload.durationMinutes).toBe(60);
    expect(payload.studentAddress).toBe("");
    expect(payload.teacherEmail).toBe("carlosalesanchez@gmail.com");
  });

  it("conserva dirección exacta únicamente en modalidad domicilio", () => {
    const payload = construirPayloadAppsScript({
      modalidad: "domicilio",
      inicioAt: "2027-01-04T07:00:00-03:00",
      duracionMin: 120,
      studentName: "Mateo Gómez",
      studentAddress: "Bulevar Artigas 1234, Montevideo",
      parentEmail: "tutor@profe.dev",
      subject: "Robótica y Python",
    });

    expect(payload.modalidadKey).toBe("domicilio");
    expect(payload.modality).toBe("A domicilio");
    expect(payload.localStartNoTz).toBe("2027-01-04T07:00:00");
    expect(payload.durationMinutes).toBe(120);
    expect(payload.studentAddress).toBe("Bulevar Artigas 1234, Montevideo");
    expect(payload.parentEmail).toBe("tutor@profe.dev");
  });

  it("arma payload de En casa (sede) sin dirección del alumno", () => {
    const payload = construirPayloadAppsScript({
      modalidad: "sede",
      inicioAt: "2027-01-04T07:30:00-03:00",
      duracionMin: 90,
      studentName: "Mateo Gómez",
      studentAddress: "Bulevar Artigas 1234, Montevideo",
    });

    expect(payload.modalidadKey).toBe("sede");
    expect(payload.modality).toBe("En casa (La Blanqueada)");
    expect(payload.studentAddress).toBe("");
    expect(payload.localStartNoTz).toBe("2027-01-04T07:30:00");
  });
});
