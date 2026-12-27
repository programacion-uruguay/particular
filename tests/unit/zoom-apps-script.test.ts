import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  DEFAULT_ZOOM_APPS_SCRIPT_URL,
  DEFAULT_ZOOM_HOST_EMAIL,
  getZoomAppsScriptUrl,
  getZoomHostEmail,
} from "../../src/lib/env";
import {
  construirPayloadAppsScript,
  extraerZoomNumericId,
} from "../../src/lib/zoom-apps-script";

describe("getZoomAppsScriptUrl()", () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("en test/dev sin variable devuelve null para evitar envíos accidentales", () => {
    delete process.env.ZOOM_APPS_SCRIPT_URL;
    delete process.env.GOOGLE_CALENDAR_AVAILABILITY_URL;
    delete process.env.VERCEL;
    vi.stubEnv("NODE_ENV", "test");

    expect(getZoomAppsScriptUrl()).toBeNull();
    vi.unstubAllEnvs();
  });

  it("en Vercel sin variable usa DEFAULT_ZOOM_APPS_SCRIPT_URL", () => {
    delete process.env.ZOOM_APPS_SCRIPT_URL;
    delete process.env.GOOGLE_CALENDAR_AVAILABILITY_URL;
    process.env.VERCEL = "1";

    expect(getZoomAppsScriptUrl()).toBe(DEFAULT_ZOOM_APPS_SCRIPT_URL);
  });

  it("con ZOOM_APPS_SCRIPT_URL='off' desactiva la integración", () => {
    process.env.ZOOM_APPS_SCRIPT_URL = "off";
    process.env.VERCEL = "1";

    expect(getZoomAppsScriptUrl()).toBeNull();
  });

  it("usa la URL personalizada cuando ZOOM_APPS_SCRIPT_URL es https://", () => {
    process.env.ZOOM_APPS_SCRIPT_URL = "https://custom.example/exec";

    expect(getZoomAppsScriptUrl()).toBe("https://custom.example/exec");
  });

  it("permite loopback http://127.0.0.1 fuera de producción para QA local", () => {
    process.env.ZOOM_APPS_SCRIPT_URL = "http://127.0.0.1:4010/exec";
    vi.stubEnv("NODE_ENV", "test");

    expect(getZoomAppsScriptUrl()).toBe("http://127.0.0.1:4010/exec");
    vi.unstubAllEnvs();
  });

  it("usa carlos.sanchez@estudiantes.utec.edu.uy como host Zoom por defecto", () => {
    delete process.env.ZOOM_HOST_EMAIL;
    expect(getZoomHostEmail()).toBe(DEFAULT_ZOOM_HOST_EMAIL);
    expect(DEFAULT_ZOOM_HOST_EMAIL).toBe("carlos.sanchez@estudiantes.utec.edu.uy");

    process.env.ZOOM_HOST_EMAIL = "otro@ejemplo.com";
    expect(getZoomHostEmail()).toBe("otro@ejemplo.com");
  });
});

describe("zoom-apps-script.ts (construirPayloadAppsScript)", () => {
  it("arma payload de Zoom sin enviar dirección física, con host UTEC y docente Gmail", () => {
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
    expect(payload.parentEmail).toBe("");
    expect(payload.teacherEmail).toBe("carlosalesanchez@gmail.com");
    expect(payload.zoomHostEmail).toBe("carlos.sanchez@estudiantes.utec.edu.uy");
  });

  it("usa bookerEmail como studentEmail o parentEmail para asegurar que el usuario logueado reciba el link", () => {
    const sinStudentEmail = construirPayloadAppsScript({
      modalidad: "online",
      inicioAt: "2026-12-28T07:00:00-03:00",
      duracionMin: 90,
      studentName: "Sofía",
      bookerEmail: "logueado@ejemplo.com",
    });

    expect(sinStudentEmail.studentEmail).toBe("logueado@ejemplo.com");
    expect(sinStudentEmail.bookerEmail).toBe("logueado@ejemplo.com");

    const conStudentEmailDistinto = construirPayloadAppsScript({
      modalidad: "online",
      inicioAt: "2026-12-28T07:00:00-03:00",
      duracionMin: 90,
      studentName: "Mateo",
      studentEmail: "mateo@ejemplo.com",
      bookerEmail: "tutor.logueado@ejemplo.com",
    });

    expect(conStudentEmailDistinto.studentEmail).toBe("mateo@ejemplo.com");
    expect(conStudentEmailDistinto.parentEmail).toBe("tutor.logueado@ejemplo.com");
    expect(conStudentEmailDistinto.bookerEmail).toBe("tutor.logueado@ejemplo.com");
  });

  it("usa teacherEmail como parentEmail si no hay email de alumno, tutor ni bookerEmail", () => {
    const payload = construirPayloadAppsScript({
      modalidad: "online",
      inicioAt: "2026-12-28T07:00:00-03:00",
      duracionMin: 90,
      studentName: "Alumno Sin Correo",
    });

    expect(payload.studentEmail).toBe("");
    expect(payload.parentEmail).toBe("carlosalesanchez@gmail.com");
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

  it("extrae el ID numérico de Zoom desde meetingId o desde la URL de Zoom", () => {
    expect(extraerZoomNumericId("944 730 78777", null)).toBe("94473078777");
    expect(
      extraerZoomNumericId(
        null,
        "https://us05web.zoom.us/j/94473078777?pwd=abc",
      ),
    ).toBe("94473078777");
    expect(extraerZoomNumericId("Presencial", "https://zoom.us/")).toBeNull();
  });
});
