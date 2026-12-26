import "server-only";
import type { ModalidadClase } from "./almanaque";
import {
  getTeacherNotificationEmail,
  getZoomAppsScriptUrl,
  isAdminSupabaseConfigured,
} from "./env";
import { createAdminClient } from "./supabase/admin";
import { ZONA_HORARIA } from "./time";

export interface InputPayloadAppsScript {
  modalidad: ModalidadClase;
  inicioAt: string;
  duracionMin: number;
  studentName: string;
  studentEmail?: string;
  studentPhone?: string;
  studentAddress?: string;
  parentEmail?: string;
  teacherEmail?: string;
  subject?: string;
  notes?: string;
  skipZoomCreation?: boolean;
  existingJoinUrl?: string;
}

export interface PayloadAppsScript {
  source: "particular-portal";
  modalidadKey: ModalidadClase;
  modality: string;
  startTime: string;
  localStartNoTz: string;
  durationMinutes: number;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  studentAddress: string;
  parentEmail: string;
  teacherEmail: string;
  subject: string;
  notes: string;
  skipZoomCreation?: boolean;
  existingJoinUrl?: string;
}

export interface ContextoNotificacionClase {
  claseId: string;
  modalidad: ModalidadClase;
  inicioAt: string;
  duracionMin: number;
  ubicacionOUrl: string | null;
  zoomMeetingId: string | null;
  zoomNumericId: string | null;
  zoomPasscode: string | null;
  googleCalendarEventId: string | null;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  studentAddress: string;
  parentEmail: string;
  subject: string;
}

export interface ResultadoSyncAppsScript {
  configurado: boolean;
  ok: boolean;
  joinUrl?: string;
  meetingId?: string;
  numericId?: string;
  passcode?: string;
  calendarEventId?: string;
  emailEnviado?: boolean;
  error?: string;
}

interface AppsScriptCreateResponse {
  ok?: boolean;
  error?: string;
  joinUrl?: string;
  meetingId?: string;
  numericId?: string;
  passcode?: string;
  calendarEventId?: string;
}

const formatterLocalNoTz = new Intl.DateTimeFormat("sv-SE", {
  timeZone: ZONA_HORARIA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function toLocalStartNoTz(iso: string): string {
  const fecha = new Date(iso);
  return formatterLocalNoTz.format(fecha).replace(" ", "T");
}

function modalityLabelForScript(modalidad: ModalidadClase): string {
  if (modalidad === "online") return "Online (Zoom)";
  if (modalidad === "domicilio") return "A domicilio";
  return "En casa (La Blanqueada)";
}

/**
 * Construye el payload JSON esperado por docs/google-apps-script-zoom.gs.
 * Por privacidad, solo envía studentAddress cuando la modalidad es "domicilio".
 */
export function construirPayloadAppsScript(
  input: InputPayloadAppsScript,
): PayloadAppsScript {
  return {
    source: "particular-portal",
    modalidadKey: input.modalidad,
    modality: modalityLabelForScript(input.modalidad),
    startTime: new Date(input.inicioAt).toISOString(),
    localStartNoTz: toLocalStartNoTz(input.inicioAt),
    durationMinutes: input.duracionMin,
    studentName: input.studentName || "Estudiante",
    studentEmail: (input.studentEmail ?? "").trim(),
    studentPhone: (input.studentPhone ?? "").trim(),
    studentAddress:
      input.modalidad === "domicilio" ? (input.studentAddress ?? "").trim() : "",
    parentEmail: (input.parentEmail ?? "").trim(),
    teacherEmail: (input.teacherEmail ?? "").trim() || getTeacherNotificationEmail(),
    subject: (input.subject ?? "").trim() || "Programación",
    notes: (input.notes ?? "").trim(),
    ...(input.skipZoomCreation ? { skipZoomCreation: true } : {}),
    ...(input.existingJoinUrl ? { existingJoinUrl: input.existingJoinUrl } : {}),
  };
}

async function obtenerDatosAlumnoParaNotificacion(alumnoId: string) {
  const admin = createAdminClient();

  const { data: alumno } = await admin
    .from("alumnos")
    .select("id, nombre_completo, curso, direccion_domicilio, perfil_id")
    .eq("id", alumnoId)
    .maybeSingle();

  if (!alumno) return null;

  let studentEmail = "";
  let studentPhone = "";
  if (alumno.perfil_id) {
    const { data: perfilAlumno } = await admin
      .from("perfiles")
      .select("email, telefono")
      .eq("id", alumno.perfil_id)
      .maybeSingle();
    studentEmail = perfilAlumno?.email ?? "";
    studentPhone = perfilAlumno?.telefono ?? "";
  }

  let parentEmail = "";
  const { data: vinculos } = await admin
    .from("vinculos_tutor_alumno")
    .select("tutor_id")
    .eq("alumno_id", alumno.id)
    .limit(1);

  const tutorId = vinculos?.[0]?.tutor_id;
  if (tutorId) {
    const { data: perfilTutor } = await admin
      .from("perfiles")
      .select("email, telefono")
      .eq("id", tutorId)
      .maybeSingle();
    parentEmail = perfilTutor?.email ?? "";
    if (!studentPhone && perfilTutor?.telefono) {
      studentPhone = perfilTutor.telefono;
    }
  }

  return {
    studentName: alumno.nombre_completo,
    studentEmail,
    studentPhone,
    studentAddress: alumno.direccion_domicilio ?? "",
    parentEmail,
    subject: alumno.curso?.trim() || "Programación",
  };
}

/**
 * Lee del lado servidor (Service Role) los datos completos necesarios para
 * notificar al docente por email y crear/borrar reuniones Zoom.
 * Nunca se debe devolver direccion_domicilio al navegador de alumnos/tutores.
 */
export async function obtenerContextoNotificacionClase(
  claseId: string,
): Promise<ContextoNotificacionClase | null> {
  if (!isAdminSupabaseConfigured()) return null;

  const admin = createAdminClient();
  const { data: clase } = await admin
    .from("clases")
    .select(
      "id, alumno_id, inicio_at, fin_at, modalidad, ubicacion_o_url, zoom_meeting_id, zoom_numeric_id, zoom_passcode, google_calendar_event_id",
    )
    .eq("id", claseId)
    .maybeSingle();

  if (!clase) return null;

  const alumnoInfo = await obtenerDatosAlumnoParaNotificacion(clase.alumno_id);
  if (!alumnoInfo) return null;

  const duracionMin = Math.max(
    30,
    Math.round(
      (new Date(clase.fin_at).getTime() - new Date(clase.inicio_at).getTime()) /
        60_000,
    ),
  );

  return {
    claseId: clase.id,
    modalidad: clase.modalidad,
    inicioAt: clase.inicio_at,
    duracionMin,
    ubicacionOUrl: clase.ubicacion_o_url,
    zoomMeetingId: clase.zoom_meeting_id,
    zoomNumericId: clase.zoom_numeric_id,
    zoomPasscode: clase.zoom_passcode,
    googleCalendarEventId: clase.google_calendar_event_id,
    ...alumnoInfo,
  };
}

async function postAppsScript(
  payload: Record<string, unknown>,
): Promise<AppsScriptCreateResponse> {
  const url = getZoomAppsScriptUrl();
  if (!url) {
    return { ok: false, error: "ZOOM_APPS_SCRIPT_URL no configurada." };
  }

  const res = await fetch(url, {
    method: "POST",
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    return { ok: false, error: `Apps Script respondió HTTP ${res.status}.` };
  }

  return (await res.json()) as AppsScriptCreateResponse;
}

export async function guardarMetadatosZoomEnClase(
  claseId: string,
  meta: {
    joinUrl?: string;
    meetingId?: string;
    numericId?: string;
    passcode?: string;
    calendarEventId?: string;
    actualizarUrl?: boolean;
  },
): Promise<void> {
  if (!isAdminSupabaseConfigured()) return;

  const patch: import("@/types/database").TablesUpdate<"clases"> = {};
  if (meta.calendarEventId) {
    patch.google_calendar_event_id = meta.calendarEventId;
  }
  if (meta.actualizarUrl && meta.joinUrl?.startsWith("https://")) {
    patch.ubicacion_o_url = meta.joinUrl;
  }
  if (meta.meetingId && meta.meetingId !== "Presencial" && meta.meetingId !== "Enlace manual") {
    patch.zoom_meeting_id = meta.meetingId;
  }
  if (meta.numericId) {
    patch.zoom_numeric_id = meta.numericId;
  }
  if (meta.passcode && meta.passcode !== "-") {
    patch.zoom_passcode = meta.passcode;
  }

  if (Object.keys(patch).length === 0) return;

  const admin = createAdminClient();
  await admin.from("clases").update(patch).eq("id", claseId);
}

/**
 * Sincroniza una clase recién creada en Supabase contra Google Apps Script:
 * - Si es Zoom ("online"): crea la reunión en tu Zoom, guarda link/ID/código
 *   y manda email a carlosalesanchez@gmail.com (+ alumno/tutor).
 * - Si es Domicilio: manda email con la dirección exacta al docente.
 * - Si es En casa: manda email con fecha y horario al docente.
 */
export async function sincronizarReservaConAppsScript(
  claseId: string,
  opciones?: { skipZoomCreation?: boolean },
): Promise<ResultadoSyncAppsScript> {
  if (!getZoomAppsScriptUrl()) {
    return { configurado: false, ok: false };
  }

  try {
    const ctx = await obtenerContextoNotificacionClase(claseId);
    if (!ctx) {
      return {
        configurado: true,
        ok: false,
        error: "No se pudo leer el contexto de la clase para notificar.",
      };
    }

    const skipZoom =
      opciones?.skipZoomCreation ??
      (ctx.modalidad === "online" && Boolean(ctx.ubicacionOUrl?.startsWith("https://")));

    const payload = construirPayloadAppsScript({
      modalidad: ctx.modalidad,
      inicioAt: ctx.inicioAt,
      duracionMin: ctx.duracionMin,
      studentName: ctx.studentName,
      studentEmail: ctx.studentEmail,
      studentPhone: ctx.studentPhone,
      studentAddress: ctx.studentAddress,
      parentEmail: ctx.parentEmail,
      subject: ctx.subject,
      skipZoomCreation: skipZoom,
      existingJoinUrl: skipZoom ? ctx.ubicacionOUrl ?? undefined : undefined,
    });

    const json = await postAppsScript(payload as unknown as Record<string, unknown>);
    if (!json.ok) {
      return {
        configurado: true,
        ok: false,
        error: json.error ?? "No se pudo sincronizar con Zoom / Gmail.",
      };
    }

    await guardarMetadatosZoomEnClase(claseId, {
      joinUrl: json.joinUrl,
      meetingId: json.meetingId,
      numericId: json.numericId,
      passcode: json.passcode,
      calendarEventId: json.calendarEventId,
      actualizarUrl: ctx.modalidad === "online" && !skipZoom,
    });

    return {
      configurado: true,
      ok: true,
      joinUrl: json.joinUrl || ctx.ubicacionOUrl || undefined,
      meetingId: json.meetingId,
      numericId: json.numericId,
      passcode: json.passcode,
      calendarEventId: json.calendarEventId,
      emailEnviado: true,
    };
  } catch (err) {
    return {
      configurado: true,
      ok: false,
      error: err instanceof Error ? err.message : "Error de red con Apps Script.",
    };
  }
}

/**
 * Crea la reunión de Zoom antes de insertar la clase desde /docente cuando el
 * docente dejó el enlace en blanco (exigido por el trigger clases_preparar).
 */
export async function crearZoomPrevioParaDocente(params: {
  alumnoId: string;
  inicioAt: string;
  duracionMin: number;
}): Promise<ResultadoSyncAppsScript & { snapshot?: Omit<ContextoNotificacionClase, "claseId"> }> {
  if (!getZoomAppsScriptUrl()) {
    return { configurado: false, ok: false };
  }

  if (!isAdminSupabaseConfigured()) {
    return {
      configurado: true,
      ok: false,
      error: "Falta SUPABASE_SERVICE_ROLE_KEY para crear la reunión de Zoom automáticamente.",
    };
  }

  try {
    const alumnoInfo = await obtenerDatosAlumnoParaNotificacion(params.alumnoId);
    if (!alumnoInfo) {
      return { configurado: true, ok: false, error: "Alumno no encontrado." };
    }

    const payload = construirPayloadAppsScript({
      modalidad: "online",
      inicioAt: params.inicioAt,
      duracionMin: params.duracionMin,
      ...alumnoInfo,
    });

    const json = await postAppsScript(payload as unknown as Record<string, unknown>);
    if (!json.ok || !json.joinUrl?.startsWith("https://")) {
      return {
        configurado: true,
        ok: false,
        error: json.error ?? "Zoom no devolvió un enlace válido.",
      };
    }

    return {
      configurado: true,
      ok: true,
      joinUrl: json.joinUrl,
      meetingId: json.meetingId,
      numericId: json.numericId,
      passcode: json.passcode,
      calendarEventId: json.calendarEventId,
      emailEnviado: true,
      snapshot: {
        modalidad: "online",
        inicioAt: params.inicioAt,
        duracionMin: params.duracionMin,
        ubicacionOUrl: json.joinUrl,
        zoomMeetingId: json.meetingId ?? null,
        zoomNumericId: json.numericId ?? null,
        zoomPasscode: json.passcode ?? null,
        googleCalendarEventId: json.calendarEventId ?? null,
        ...alumnoInfo,
      },
    };
  } catch (err) {
    return {
      configurado: true,
      ok: false,
      error: err instanceof Error ? err.message : "Error creando reunión Zoom.",
    };
  }
}

export async function notificarCancelacionAppsScript(
  snapshot: Omit<ContextoNotificacionClase, "claseId">,
  lateCancel: boolean,
): Promise<void> {
  if (!getZoomAppsScriptUrl()) return;

  try {
    await postAppsScript({
      action: "cancel",
      meetingNumericId: snapshot.zoomNumericId ?? "",
      calendarEventId: snapshot.googleCalendarEventId ?? "",
      studentName: snapshot.studentName,
      studentEmail: snapshot.studentEmail,
      parentEmail: snapshot.parentEmail,
      teacherEmail: getTeacherNotificationEmail(),
      modality: modalityLabelForScript(snapshot.modalidad),
      subject: snapshot.subject,
      startTime: new Date(snapshot.inicioAt).toISOString(),
      lateCancel,
    });
  } catch {
    // No bloquear la cancelación en la base si falla la notificación externa
  }
}
