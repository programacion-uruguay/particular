"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  esFechaISO,
  esHoraHHMM,
  hayConflictoConIntervalos,
  type ModalidadClase,
} from "@/lib/almanaque";
import { isZoomAppsScriptConfigured } from "@/lib/env";
import { cargarOcupadosGoogleCalendar } from "@/lib/google-calendar";
import {
  notificarCancelacionAppsScript,
  obtenerContextoNotificacionClase,
  sincronizarReservaConAppsScript,
} from "@/lib/zoom-apps-script";

export interface PortalCancelState {
  ok: boolean;
  error: string | null;
  message: string | null;
}

export interface PortalAgendaState {
  ok: boolean;
  error: string | null;
  message: string | null;
  clase?: {
    clase_id: string;
    inicio_at: string;
    fin_at: string;
    modalidad: ModalidadClase;
    ubicacion_o_url: string | null;
    zoom_meeting_id?: string | null;
    zoom_passcode?: string | null;
    email_enviado?: boolean;
    alerta_saldo_bajo: boolean;
  };
}

const agendarPortalSchema = z
  .object({
    fecha: z.string().refine(esFechaISO, "Elegí una fecha válida."),
    hora: z.string().refine(esHoraHHMM, "Elegí un horario válido."),
    duracion_min: z.coerce
      .number()
      .int()
      .refine((v) => v >= 60 && v <= 240 && v % 30 === 0, {
        message: "Elegí una duración entre 1 h y 4 h en bloques de 30 minutos.",
      }),
    modalidad: z.enum(["online", "sede", "domicilio"]),
    docente_id: z.string().uuid().optional().or(z.literal("")),
    alumno_id: z.string().uuid().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.modalidad === "domicilio" && data.duracion_min < 120) {
      ctx.addIssue({
        code: "custom",
        path: ["duracion_min"],
        message:
          "Las clases a domicilio requieren un mínimo obligatorio de 2 horas (120 min).",
      });
    }
  });

function mapPortalAgendaError(msg: string | undefined): string {
  if (!msg) return "No pudimos confirmar tu reserva. Probá nuevamente.";
  if (msg.includes("DOMICILIO_MINIMO_2H")) {
    return "Las clases a domicilio requieren un mínimo obligatorio de 2 horas (4 bloques de 30 min).";
  }
  if (msg.includes("SOLAPE_HORARIO") || msg.includes("clases_sin_solape")) {
    return "Ese horario acaba de ocuparse o choca con el margen de traslado de 30 min. Elegí otra franja.";
  }
  if (msg.includes("DOMICILIO_SIN_DIRECCION_VALIDADA")) {
    return "Todavía no tenés una dirección validada para clases a domicilio. Coordiná primero con tu docente o elegí Zoom / En mi casa.";
  }
  if (msg.includes("FUERA_DE_DISPONIBILIDAD")) {
    return "Ese horario ya no está disponible para la modalidad elegida. Actualizá el almanaque y probá otra franja.";
  }
  if (msg.includes("DIA_FERIADO")) {
    return "No se dictan clases en días feriados. Elegí otro día del almanaque.";
  }
  if (msg.includes("HORARIO_PASADO")) {
    return "Reservá con al menos 30 minutos de anticipación.";
  }
  if (msg.includes("HORARIO_FUERA_DE_RANGO")) {
    return "Solo podés reservar para este mes o el mes siguiente.";
  }
  if (msg.includes("SIN_PERMISO")) {
    return "No tenés permiso para agendar esa clase desde tu cuenta.";
  }
  return "No pudimos confirmar tu reserva. Verificá los datos e intentá otra vez.";
}

export async function agendarClasePortalAction(
  formData: FormData,
): Promise<PortalAgendaState> {
  const parsed = agendarPortalSchema.safeParse({
    fecha: formData.get("fecha"),
    hora: formData.get("hora"),
    duracion_min: formData.get("duracion_min"),
    modalidad: formData.get("modalidad"),
    docente_id: String(formData.get("docente_id") ?? "").trim(),
    alumno_id: String(formData.get("alumno_id") ?? "").trim(),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Revisá los datos seleccionados.",
      message: null,
    };
  }

  const { fecha, hora, duracion_min, modalidad, docente_id, alumno_id } =
    parsed.data;

  // Verificación opcional contra bloqueos externos de Google Calendar
  const gcal = await cargarOcupadosGoogleCalendar(fecha, fecha);
  if (
    gcal.sincronizado &&
    hayConflictoConIntervalos(fecha, hora, duracion_min, modalidad, 30, gcal.ocupados)
  ) {
    return {
      ok: false,
      error:
        "Ese horario acaba de ocuparse en el calendario del docente. Elegí otra franja disponible.",
      message: null,
    };
  }

  // Uruguay (America/Montevideo) es UTC-03:00 fijo.
  const inicioAt = `${fecha}T${hora}:00-03:00`;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("portal_agendar_clase", {
    p_inicio_at: inicioAt,
    p_duracion_min: duracion_min,
    p_modalidad: modalidad,
    p_docente_id: docente_id || undefined,
    p_alumno_id: alumno_id || undefined,
  });

  if (error) {
    return {
      ok: false,
      error: mapPortalAgendaError(error.message),
      message: null,
    };
  }

  const res = (data ?? {}) as {
    clase_id?: string;
    inicio_at?: string;
    fin_at?: string;
    modalidad?: ModalidadClase;
    ubicacion_o_url?: string | null;
    alerta_saldo_bajo?: boolean;
  };

  let finalUrl: string | null = res.ubicacion_o_url ?? null;
  let zoomMeetingId: string | null = null;
  let zoomPasscode: string | null = null;
  let emailEnviado = false;
  let syncError: string | null = null;

  if (res.clase_id && isZoomAppsScriptConfigured()) {
    const { data: authData } = await supabase.auth.getUser();
    let bookerEmail = authData.user?.email?.trim() || undefined;
    if (!bookerEmail) {
      const { data: perfilData } = await supabase.rpc("mi_perfil");
      const perfil = (perfilData ?? {}) as { email?: string | null };
      bookerEmail = perfil.email?.trim() || undefined;
    }

    const sync = await sincronizarReservaConAppsScript(res.clase_id, {
      bookerEmail,
    });
    if (sync.ok) {
      emailEnviado = Boolean(sync.emailEnviado);
      if (modalidad === "online" && sync.joinUrl) {
        finalUrl = sync.joinUrl;
        zoomMeetingId =
          sync.meetingId && sync.meetingId !== "Presencial" && sync.meetingId !== "Enlace manual"
            ? sync.meetingId
            : null;
        zoomPasscode = sync.passcode && sync.passcode !== "-" ? sync.passcode : null;
      }
    } else if (sync.configurado) {
      syncError = sync.error ?? "No se pudo conectar con Zoom / Gmail.";
    }
  }

  revalidatePath("/portal");
  revalidatePath("/portal/agendar");
  revalidatePath("/docente");
  revalidatePath("/");

  let message = "¡Clase reservada!";
  if (modalidad === "online") {
    if (finalUrl?.startsWith("https://")) {
      message = emailEnviado
        ? "¡Clase reservada por Zoom! Generamos tu enlace y enviamos la confirmación por email."
        : "¡Clase reservada por Zoom! Ya tenés tu enlace listo abajo.";
    } else if (syncError) {
      message = `¡Fecha reservada! No pudimos generar el Zoom automático todavía (${syncError}). Podés reintentar con un clic desde "Enlaces de Zoom" en tu portal.`;
    } else {
      message = emailEnviado
        ? "¡Clase reservada por Zoom! Enviamos el aviso; tu docente cargará el enlace antes de la clase."
        : "¡Clase reservada! Tu docente cargará el enlace de Zoom antes de la clase.";
    }
  } else if (modalidad === "domicilio") {
    message = emailEnviado
      ? "¡Fecha reservada a domicilio! Enviamos la dirección y el horario por email."
      : syncError
        ? `¡Fecha reservada a domicilio! No se pudo enviar el aviso por email (${syncError}).`
        : "¡Fecha reservada a domicilio!";
  } else {
    message = emailEnviado
      ? "¡Fecha reservada en casa (La Blanqueada)! Enviamos el horario por email."
      : syncError
        ? `¡Fecha reservada en casa! No se pudo enviar el aviso por email (${syncError}).`
        : "¡Fecha reservada en casa (La Blanqueada)!";
  }

  if (res.alerta_saldo_bajo) {
    message += " Recordá coordinar la carga de horas si tu saldo está en 0 o negativo.";
  }

  return {
    ok: true,
    error: null,
    message,
    clase: res.clase_id
      ? {
          clase_id: res.clase_id,
          inicio_at: res.inicio_at ?? inicioAt,
          fin_at: res.fin_at ?? inicioAt,
          modalidad: res.modalidad ?? modalidad,
          ubicacion_o_url: finalUrl,
          zoom_meeting_id: zoomMeetingId,
          zoom_passcode: zoomPasscode,
          email_enviado: emailEnviado,
          alerta_saldo_bajo: Boolean(res.alerta_saldo_bajo),
        }
      : undefined,
  };
}

export async function reprogramarClasePortalAction(params: {
  claseId: string;
  fecha: string;
  hora: string;
  duracionMin: number;
  modalidad: ModalidadClase;
}): Promise<PortalAgendaState> {
  const validId = z.string().uuid("Clase inválida.").safeParse(params.claseId);
  if (!validId.success) {
    return { ok: false, error: "Clase inválida.", message: null };
  }

  const parsed = agendarPortalSchema.safeParse({
    fecha: params.fecha,
    hora: params.hora,
    duracion_min: params.duracionMin,
    modalidad: params.modalidad,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Revisá los datos seleccionados.",
      message: null,
    };
  }

  const snapshot = await obtenerContextoNotificacionClase(validId.data);
  if (!snapshot) {
    return {
      ok: false,
      error: "No encontramos la clase o no tenés permiso para modificarla.",
      message: null,
    };
  }

  if (new Date(snapshot.inicioAt).getTime() - Date.now() < 60 * 60_000) {
    return {
      ok: false,
      error: "Solo podés modificar una clase con más de 1 hora de anticipación.",
      message: null,
    };
  }

  const { fecha, hora, duracion_min, modalidad } = parsed.data;
  const inicioAt = `${fecha}T${hora}:00-03:00`;
  const nuevoIniMs = new Date(inicioAt).getTime();
  const nuevoFinMs = nuevoIniMs + duracion_min * 60_000;
  const viejoIniMs = new Date(snapshot.inicioAt).getTime();
  const viejoFinMs = viejoIniMs + snapshot.duracionMin * 60_000;

  const gcal = await cargarOcupadosGoogleCalendar(fecha, fecha);
  if (gcal.sincronizado) {
    const ocupadosSinPropia = gcal.ocupados.filter((o) => {
      const oIni = new Date(o.inicio_at).getTime();
      const oFin = new Date(o.fin_at).getTime();
      return !(Math.abs(oIni - viejoIniMs) < 60_000 && Math.abs(oFin - viejoFinMs) < 60_000);
    });
    if (
      hayConflictoConIntervalos(fecha, hora, duracion_min, modalidad, 30, ocupadosSinPropia)
    ) {
      return {
        ok: false,
        error: "Ese horario está ocupado en el calendario del docente.",
        message: null,
      };
    }
  }

  const supabase = await createClient();
  const solapaConsigoMisma =
    nuevoIniMs < viejoFinMs + 30 * 60_000 && nuevoFinMs + 30 * 60_000 > viejoIniMs;

  if (solapaConsigoMisma) {
    const { error: errCancelPrimero } = await supabase.rpc("cancelar_clase", {
      p_clase_id: validId.data,
      p_motivo: "Reprogramación desde agenda semanal",
    });
    if (errCancelPrimero) {
      return {
        ok: false,
        error: "No pudimos liberar el horario anterior para reprogramar.",
        message: null,
      };
    }
  }

  const { data, error } = await supabase.rpc("portal_agendar_clase", {
    p_inicio_at: inicioAt,
    p_duracion_min: duracion_min,
    p_modalidad: modalidad,
  });

  if (error) {
    return {
      ok: false,
      error: mapPortalAgendaError(error.message),
      message: null,
    };
  }

  if (!solapaConsigoMisma) {
    await supabase.rpc("cancelar_clase", {
      p_clase_id: validId.data,
      p_motivo: "Reprogramación desde agenda semanal",
    });
  }

  await notificarCancelacionAppsScript(snapshot, false);

  const res = (data ?? {}) as {
    clase_id?: string;
    inicio_at?: string;
    fin_at?: string;
    modalidad?: ModalidadClase;
    ubicacion_o_url?: string | null;
    alerta_saldo_bajo?: boolean;
  };

  let finalUrl: string | null = res.ubicacion_o_url ?? null;
  let zoomMeetingId: string | null = null;
  let zoomPasscode: string | null = null;
  let emailEnviado = false;

  if (res.clase_id && isZoomAppsScriptConfigured()) {
    const { data: authData } = await supabase.auth.getUser();
    let bookerEmail = authData.user?.email?.trim() || undefined;
    if (!bookerEmail) {
      const { data: perfilData } = await supabase.rpc("mi_perfil");
      const perfil = (perfilData ?? {}) as { email?: string | null };
      bookerEmail = perfil.email?.trim() || undefined;
    }

    const sync = await sincronizarReservaConAppsScript(res.clase_id, {
      bookerEmail,
    });
    if (sync.ok) {
      emailEnviado = Boolean(sync.emailEnviado);
      if (modalidad === "online" && sync.joinUrl) {
        finalUrl = sync.joinUrl;
        zoomMeetingId =
          sync.meetingId &&
          sync.meetingId !== "Presencial" &&
          sync.meetingId !== "Enlace manual"
            ? sync.meetingId
            : null;
        zoomPasscode = sync.passcode && sync.passcode !== "-" ? sync.passcode : null;
      }
    }
  }

  revalidatePath("/portal");
  revalidatePath("/portal/agendar");
  revalidatePath("/docente");
  revalidatePath("/");

  return {
    ok: true,
    error: null,
    message: "¡Clase reprogramada correctamente!",
    clase: res.clase_id
      ? {
          clase_id: res.clase_id,
          inicio_at: res.inicio_at ?? inicioAt,
          fin_at: res.fin_at ?? inicioAt,
          modalidad: res.modalidad ?? modalidad,
          ubicacion_o_url: finalUrl,
          zoom_meeting_id: zoomMeetingId,
          zoom_passcode: zoomPasscode,
          email_enviado: emailEnviado,
          alerta_saldo_bajo: Boolean(res.alerta_saldo_bajo),
        }
      : undefined,
  };
}

export async function cancelarClasePortalAction(
  _prev: PortalCancelState,
  formData: FormData,
): Promise<PortalCancelState> {
  const claseId = String(formData.get("clase_id") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim();

  if (!claseId) {
    return { ok: false, error: "Clase no encontrada.", message: null };
  }

  const snapshot = await obtenerContextoNotificacionClase(claseId);
  if (snapshot) {
    const diffMs = new Date(snapshot.inicioAt).getTime() - Date.now();
    if (diffMs < 60 * 60_000) {
      return {
        ok: false,
        error:
          "Solo podés cancelar una clase con más de 1 hora de anticipación.",
        message: null,
      };
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancelar_clase", {
    p_clase_id: claseId,
    p_motivo: motivo || undefined,
  });

  if (error) {
    return {
      ok: false,
      error: "No se pudo cancelar la clase. Verificá que no haya comenzado.",
      message: null,
    };
  }

  const res = data as { estado?: string; horas_descontadas?: number } | null;

  if (snapshot) {
    await notificarCancelacionAppsScript(
      snapshot,
      res?.estado === "cancelada_fuera_termino",
    );
  }

  revalidatePath("/portal");
  revalidatePath("/portal/agendar");
  revalidatePath("/docente");
  revalidatePath("/");

  if (res?.estado === "cancelada_fuera_termino") {
    return {
      ok: true,
      error: null,
      message: `Cancelada fuera de término (< 60 min). Se descontaron ${res.horas_descontadas ?? 1} h.`,
    };
  }

  return {
    ok: true,
    error: null,
    message: "Clase cancelada en término (sin descuento de horas).",
  };
}

const estadoRecursoSchema = z.object({
  asignacion_id: z.string().uuid("Asignación inválida."),
  estado: z.enum(["pendiente", "en_curso", "completado"]),
});

export async function actualizarEstadoRecursoPortalAction(
  asignacionId: string,
  estado: "pendiente" | "en_curso" | "completado",
): Promise<{ ok: boolean; error: string | null }> {
  const parsed = estadoRecursoSchema.safeParse({
    asignacion_id: asignacionId,
    estado,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("portal_actualizar_estado_recurso", {
    p_asignacion_id: parsed.data.asignacion_id,
    p_estado: parsed.data.estado,
  });

  if (error) {
    if (error.message.includes("SIN_PERMISO")) {
      return {
        ok: false,
        error: "No tenés permiso para actualizar esta asignación.",
      };
    }
    return {
      ok: false,
      error: "No pudimos actualizar el progreso. Intentá nuevamente.",
    };
  }

  revalidatePath("/portal/apps");
  revalidatePath("/portal");
  revalidatePath("/docente/apps");

  return { ok: true, error: null };
}

export async function generarZoomClasePendientePortalAction(
  claseId: string,
): Promise<{
  ok: boolean;
  joinUrl: string | null;
  meetingId: string | null;
  passcode: string | null;
  error: string | null;
  message: string | null;
}> {
  const validId = z.string().uuid("Clase inválida.").safeParse(claseId);
  if (!validId.success) {
    return {
      ok: false,
      joinUrl: null,
      meetingId: null,
      passcode: null,
      error: "Clase inválida.",
      message: null,
    };
  }

  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  let bookerEmail = authData.user?.email?.trim() || undefined;
  if (!bookerEmail) {
    const { data: perfilData } = await supabase.rpc("mi_perfil");
    const perfil = (perfilData ?? {}) as { email?: string | null };
    bookerEmail = perfil.email?.trim() || undefined;
  }

  const sync = await sincronizarReservaConAppsScript(validId.data, {
    soloSiPendiente: true,
    bookerEmail,
  });

  if (!sync.configurado) {
    return {
      ok: false,
      joinUrl: null,
      meetingId: null,
      passcode: null,
      error: "La integración automática de Zoom aún no está activa en este entorno.",
      message: null,
    };
  }

  if (!sync.ok || !sync.joinUrl?.startsWith("https://")) {
    return {
      ok: false,
      joinUrl: null,
      meetingId: null,
      passcode: null,
      error:
        sync.error ??
        "No se pudo crear la reunión de Zoom automáticamente. Intentá nuevamente.",
      message: null,
    };
  }

  revalidatePath("/portal");
  revalidatePath("/portal/agendar");
  revalidatePath("/docente");

  const meetingId =
    sync.meetingId &&
    sync.meetingId !== "Presencial" &&
    sync.meetingId !== "Enlace manual"
      ? sync.meetingId
      : null;
  const passcode = sync.passcode && sync.passcode !== "-" ? sync.passcode : null;

  return {
    ok: true,
    joinUrl: sync.joinUrl,
    meetingId,
    passcode,
    error: null,
    message: sync.emailEnviado
      ? "¡Reunión creada en Zoom y confirmación enviada por email!"
      : "Esta clase ya tenía un enlace de Zoom listo.",
  };
}
