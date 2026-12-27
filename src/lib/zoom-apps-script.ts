import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, TablesUpdate } from "@/types/database";
import type { ModalidadClase } from "./almanaque";
import {
  getTeacherNotificationEmail,
  getZoomAppsScriptUrl,
  getZoomHostEmail,
  isAdminSupabaseConfigured,
} from "./env";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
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
  bookerEmail?: string;
  teacherEmail?: string;
  zoomHostEmail?: string;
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
  bookerEmail: string;
  teacherEmail: string;
  zoomHostEmail: string;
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

export function extraerZoomNumericId(
  meetingId?: string | null,
  joinUrl?: string | null,
): string | null {
  const fromMeetingId = (meetingId ?? "").replace(/\D+/g, "");
  if (fromMeetingId.length >= 9) return fromMeetingId;
  const matchUrl = (joinUrl ?? "").match(/\/j\/(\d{9,})/);
  if (matchUrl?.[1]) return matchUrl[1];
  return null;
}

/**
 * Construye el payload JSON esperado por docs/google-apps-script-zoom.gs.
 * Por privacidad, solo envía studentAddress cuando la modalidad es "domicilio".
 * Si no hay email de alumno ni de tutor, usa teacherEmail como parentEmail
 * para evitar guests: undefined en el script legacy de Google Calendar.
 */
export function construirPayloadAppsScript(
  input: InputPayloadAppsScript,
): PayloadAppsScript {
  const resolvedTeacherEmail =
    (input.teacherEmail ?? "").trim() || getTeacherNotificationEmail();
  const resolvedZoomHostEmail =
    (input.zoomHostEmail ?? "").trim() || getZoomHostEmail();
  const bookerEmail = (input.bookerEmail ?? "").trim();

  let studentEmail = (input.studentEmail ?? "").trim();
  let parentEmail = (input.parentEmail ?? "").trim();

  if (!studentEmail && bookerEmail) {
    studentEmail = bookerEmail;
  } else if (
    !parentEmail &&
    bookerEmail &&
    bookerEmail.toLowerCase() !== studentEmail.toLowerCase()
  ) {
    parentEmail = bookerEmail;
  }

  if (!studentEmail && !parentEmail) {
    parentEmail = resolvedTeacherEmail;
  }

  return {
    source: "particular-portal",
    modalidadKey: input.modalidad,
    modality: modalityLabelForScript(input.modalidad),
    startTime: new Date(input.inicioAt).toISOString(),
    localStartNoTz: toLocalStartNoTz(input.inicioAt),
    durationMinutes: input.duracionMin,
    studentName: input.studentName || "Estudiante",
    studentEmail,
    studentPhone: (input.studentPhone ?? "").trim(),
    studentAddress:
      input.modalidad === "domicilio" ? (input.studentAddress ?? "").trim() : "",
    parentEmail,
    bookerEmail,
    teacherEmail: resolvedTeacherEmail,
    zoomHostEmail: resolvedZoomHostEmail,
    subject: (input.subject ?? "").trim() || "Programación",
    notes: (input.notes ?? "").trim(),
    ...(input.skipZoomCreation ? { skipZoomCreation: true } : {}),
    ...(input.existingJoinUrl ? { existingJoinUrl: input.existingJoinUrl } : {}),
  };
}

async function obtenerDatosAlumnoConCliente(
  client: SupabaseClient<Database>,
  alumnoId: string,
) {
  const { data: alumno, error } = await client
    .from("alumnos")
    .select("id, nombre_completo, curso, direccion_domicilio, perfil_id")
    .eq("id", alumnoId)
    .maybeSingle();

  if (error || !alumno) return null;

  let studentEmail = "";
  let studentPhone = "";
  if (alumno.perfil_id) {
    const { data: perfilAlumno } = await client
      .from("perfiles")
      .select("email, telefono")
      .eq("id", alumno.perfil_id)
      .maybeSingle();
    studentEmail = perfilAlumno?.email ?? "";
    studentPhone = perfilAlumno?.telefono ?? "";
  }

  let parentEmail = "";
  const { data: vinculos } = await client
    .from("vinculos_tutor_alumno")
    .select("tutor_id")
    .eq("alumno_id", alumno.id)
    .limit(1);

  const tutorId = vinculos?.[0]?.tutor_id;
  if (tutorId) {
    const { data: perfilTutor } = await client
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

async function obtenerContextoClaseConCliente(
  client: SupabaseClient<Database>,
  claseId: string,
): Promise<ContextoNotificacionClase | null> {
  type ClaseFila = {
    id: string;
    alumno_id: string;
    inicio_at: string;
    fin_at: string;
    modalidad: ModalidadClase;
    ubicacion_o_url: string | null;
    zoom_meeting_id: string | null;
    zoom_numeric_id: string | null;
    zoom_passcode: string | null;
    google_calendar_event_id: string | null;
  };

  let clase: ClaseFila | null = null;

  const fullRes = await client
    .from("clases")
    .select(
      "id, alumno_id, inicio_at, fin_at, modalidad, ubicacion_o_url, zoom_meeting_id, zoom_numeric_id, zoom_passcode, google_calendar_event_id",
    )
    .eq("id", claseId)
    .maybeSingle();

  if (!fullRes.error && fullRes.data) {
    clase = fullRes.data;
  } else if (fullRes.error) {
    // Fallback por si la migración 0007 todavía no se ejecutó en Supabase Cloud
    const baseRes = await client
      .from("clases")
      .select("id, alumno_id, inicio_at, fin_at, modalidad, ubicacion_o_url")
      .eq("id", claseId)
      .maybeSingle();
    if (baseRes.error || !baseRes.data) return null;
    clase = {
      ...baseRes.data,
      zoom_meeting_id: null,
      zoom_numeric_id: null,
      zoom_passcode: null,
      google_calendar_event_id: null,
    };
  }

  if (!clase) return null;

  const alumnoInfo = await obtenerDatosAlumnoConCliente(client, clase.alumno_id);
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
    zoomNumericId:
      clase.zoom_numeric_id ??
      extraerZoomNumericId(clase.zoom_meeting_id, clase.ubicacion_o_url),
    zoomPasscode: clase.zoom_passcode,
    googleCalendarEventId: clase.google_calendar_event_id,
    ...alumnoInfo,
  };
}

/**
 * Lee del lado servidor los datos completos necesarios para notificar al docente
 * por email y crear/borrar reuniones Zoom, con triple respaldo:
 * 1) Admin (Service Role)  2) Staff autenticado (RLS)  3) RPCs seguras de portal.
 * Nunca se devuelve direccion_domicilio al navegador de alumnos/tutores.
 */
export async function obtenerContextoNotificacionClase(
  claseId: string,
): Promise<ContextoNotificacionClase | null> {
  // 1. Intento con Service Role (si está configurado y válido)
  if (isAdminSupabaseConfigured()) {
    try {
      const admin = createAdminClient();
      const ctxAdmin = await obtenerContextoClaseConCliente(admin, claseId);
      if (ctxAdmin) return ctxAdmin;
    } catch {
      // Continuar con respaldos autenticados
    }
  }

  // 2. Respaldo con sesión autenticada (staff con RLS sobre clases/alumnos)
  try {
    const supabase = await createClient();
    const ctxStaff = await obtenerContextoClaseConCliente(supabase, claseId);
    if (ctxStaff) return ctxStaff;

    // 3. Respaldo Portal (alumno/tutor sin SELECT directo en clases/alumnos)
    const [perfilRes, proximasRes] = await Promise.all([
      supabase.rpc("mi_perfil"),
      supabase.rpc("portal_proximas_clases"),
    ]);

    const clase = (proximasRes.data ?? []).find((c) => c.clase_id === claseId);
    if (!clase) return null;

    const perfil = (perfilRes.data ?? {}) as {
      rol?: string;
      email?: string;
      curso?: string | null;
    };

    const duracionMin = Math.max(
      30,
      Math.round(
        (new Date(clase.fin_at).getTime() - new Date(clase.inicio_at).getTime()) /
          60_000,
      ),
    );

    const studentEmail = perfil.rol === "alumno" ? (perfil.email ?? "") : "";
    const parentEmail = perfil.rol === "tutor" ? (perfil.email ?? "") : "";

    return {
      claseId: clase.clase_id,
      modalidad: clase.modalidad,
      inicioAt: clase.inicio_at,
      duracionMin,
      ubicacionOUrl: clase.ubicacion_o_url,
      zoomMeetingId: clase.zoom_meeting_id ?? null,
      zoomNumericId: extraerZoomNumericId(
        clase.zoom_meeting_id,
        clase.ubicacion_o_url,
      ),
      zoomPasscode: clase.zoom_passcode ?? null,
      googleCalendarEventId: null,
      studentName: clase.alumno_nombre,
      studentEmail,
      studentPhone: "",
      studentAddress: "",
      parentEmail,
      subject: perfil.curso?.trim() || "Programación",
    };
  } catch {
    return null;
  }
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
    signal: AbortSignal.timeout(25_000),
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    return { ok: false, error: `Apps Script respondió HTTP ${res.status}.` };
  }

  const rawText = await res.text();
  try {
    return JSON.parse(rawText) as AppsScriptCreateResponse;
  } catch {
    return {
      ok: false,
      error:
        "Google Apps Script devolvió HTML en lugar de JSON. Revisá la implementación en script.google.com.",
    };
  }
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
): Promise<boolean> {
  const urlValida =
    meta.actualizarUrl && meta.joinUrl?.startsWith("https://")
      ? meta.joinUrl.trim()
      : undefined;

  const cleanMeetingId =
    meta.meetingId &&
    meta.meetingId !== "Presencial" &&
    meta.meetingId !== "Enlace manual"
      ? meta.meetingId.trim()
      : undefined;

  const cleanNumericId = meta.numericId?.trim() || undefined;
  const cleanPasscode =
    meta.passcode && meta.passcode !== "-" ? meta.passcode.trim() : undefined;
  const cleanCalendarId = meta.calendarEventId?.trim() || undefined;

  const patch: TablesUpdate<"clases"> = {};
  if (cleanCalendarId) patch.google_calendar_event_id = cleanCalendarId;
  if (urlValida) patch.ubicacion_o_url = urlValida;
  if (cleanMeetingId) patch.zoom_meeting_id = cleanMeetingId;
  if (cleanNumericId) patch.zoom_numeric_id = cleanNumericId;
  if (cleanPasscode) patch.zoom_passcode = cleanPasscode;

  if (Object.keys(patch).length === 0) return true;

  // 1. Intento con Service Role (con fallback sin columnas 0007)
  if (isAdminSupabaseConfigured()) {
    try {
      const admin = createAdminClient();
      const { error } = await admin.from("clases").update(patch).eq("id", claseId);
      if (!error) return true;

      if (urlValida) {
        const { error: errUrl } = await admin
          .from("clases")
          .update({ ubicacion_o_url: urlValida })
          .eq("id", claseId);
        if (!errUrl) return true;
      }
    } catch {
      // Continuar con respaldos RPC
    }
  }

  // 2. Respaldo RPC 0009 (portal_guardar_enlace_zoom)
  if (urlValida) {
    try {
      const supabase = await createClient();
      const { error: errRpc09 } = await supabase.rpc(
        "portal_guardar_enlace_zoom",
        {
          p_clase_id: claseId,
          p_url: urlValida,
          p_zoom_meeting_id: cleanMeetingId,
          p_zoom_numeric_id: cleanNumericId,
          p_zoom_passcode: cleanPasscode,
          p_google_calendar_event_id: cleanCalendarId,
        },
      );
      if (!errRpc09) return true;

      // 3. Respaldo RPC 0004 (actualizar_enlace_clase, para staff si 0009 aún no corrió)
      const { error: errRpc04 } = await supabase.rpc("actualizar_enlace_clase", {
        p_clase_id: claseId,
        p_url: urlValida,
      });
      if (!errRpc04) return true;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Sincroniza una clase existente o recién creada en Supabase contra Google Apps Script:
 * - Si es Zoom ("online"): crea la reunión en tu Zoom Workspace, guarda link/ID/código
 *   y manda email a carlosalesanchez@gmail.com (+ alumno/tutor).
 * - Si es Domicilio: manda email con la dirección exacta al docente.
 * - Si es En casa: manda email con fecha y horario al docente.
 */
export async function sincronizarReservaConAppsScript(
  claseId: string,
  opciones?: {
    skipZoomCreation?: boolean;
    soloSiPendiente?: boolean;
    bookerEmail?: string;
  },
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

    if (
      opciones?.soloSiPendiente &&
      ctx.modalidad === "online" &&
      ctx.ubicacionOUrl?.startsWith("https://")
    ) {
      return {
        configurado: true,
        ok: true,
        joinUrl: ctx.ubicacionOUrl,
        meetingId: ctx.zoomMeetingId ?? undefined,
        passcode: ctx.zoomPasscode ?? undefined,
        emailEnviado: false,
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
      bookerEmail: opciones?.bookerEmail,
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
}): Promise<
  ResultadoSyncAppsScript & {
    snapshot?: Omit<ContextoNotificacionClase, "claseId">;
  }
> {
  if (!getZoomAppsScriptUrl()) {
    return { configurado: false, ok: false };
  }

  try {
    let alumnoInfo: Awaited<ReturnType<typeof obtenerDatosAlumnoConCliente>> = null;

    if (isAdminSupabaseConfigured()) {
      try {
        alumnoInfo = await obtenerDatosAlumnoConCliente(
          createAdminClient(),
          params.alumnoId,
        );
      } catch {
        // Fallback al cliente autenticado del docente
      }
    }

    if (!alumnoInfo) {
      alumnoInfo = await obtenerDatosAlumnoConCliente(
        await createClient(),
        params.alumnoId,
      );
    }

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

  const meetingNumericId =
    snapshot.zoomNumericId ||
    extraerZoomNumericId(snapshot.zoomMeetingId, snapshot.ubicacionOUrl) ||
    "";

  try {
    await postAppsScript({
      action: "cancel",
      meetingNumericId,
      meetingId: snapshot.zoomMeetingId ?? "",
      joinUrl: snapshot.ubicacionOUrl ?? "",
      calendarEventId: snapshot.googleCalendarEventId ?? "",
      studentName: snapshot.studentName,
      studentEmail: snapshot.studentEmail,
      parentEmail: snapshot.parentEmail,
      teacherEmail: getTeacherNotificationEmail(),
      modality: modalityLabelForScript(snapshot.modalidad),
      subject: snapshot.subject,
      startTime: new Date(snapshot.inicioAt).toISOString(),
      durationMinutes: snapshot.duracionMin,
      lateCancel,
    });
  } catch {
    // No bloquear la cancelación en la base si falla la notificación externa
  }
}
