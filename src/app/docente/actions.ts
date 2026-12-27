"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isZoomAppsScriptConfigured } from "@/lib/env";
import {
  crearZoomPrevioParaDocente,
  guardarMetadatosZoomEnClase,
  notificarCancelacionAppsScript,
  obtenerContextoNotificacionClase,
  sincronizarReservaConAppsScript,
} from "@/lib/zoom-apps-script";

export interface DocenteActionState {
  ok: boolean;
  error: string | null;
  message: string | null;
}

const agendarSchema = z.object({
  alumno_id: z.string().uuid("Elegí un alumno válido."),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elegí una fecha válida."),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Elegí una hora válida."),
  duracion_min: z.coerce.number().int().min(30).max(480),
  modalidad: z.enum(["online", "sede", "domicilio"]),
  ubicacion_o_url: z.string().trim().optional(),
});

function mapDbError(msg: string | undefined): string {
  if (!msg) return "Ocurrió un error al procesar la operación.";
  if (msg.includes("SOLAPE_HORARIO") || msg.includes("clases_sin_solape")) {
    return "Ese horario se superpone con otra clase o su margen de traslado de 30 min.";
  }
  if (msg.includes("DOMICILIO_SIN_DIRECCION_VALIDADA")) {
    return "El alumno no tiene una dirección validada para clases a domicilio. Validala primero en la lista de alumnos.";
  }
  if (msg.includes("MODALIDAD_ONLINE_REQUIERE_URL")) {
    return "Para modalidad Online ingresá un enlace válido que empiece con https://";
  }
  if (msg.includes("MOTIVO_OBLIGATORIO")) {
    return "Indicá un motivo de al menos 5 caracteres.";
  }
  return msg;
}

export async function agendarClaseAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const parsed = agendarSchema.safeParse({
    alumno_id: formData.get("alumno_id"),
    fecha: formData.get("fecha"),
    hora: formData.get("hora"),
    duracion_min: formData.get("duracion_min"),
    modalidad: formData.get("modalidad"),
    ubicacion_o_url: formData.get("ubicacion_o_url") ?? undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Revisá los datos de la clase.",
      message: null,
    };
  }

  // Uruguay (America/Montevideo) es UTC-03:00 fijo.
  const inicioAt = `${parsed.data.fecha}T${parsed.data.hora}:00-03:00`;
  const manualUrl = (parsed.data.ubicacion_o_url ?? "").trim();
  const zoomAuto =
    parsed.data.modalidad === "online" &&
    !manualUrl &&
    isZoomAppsScriptConfigured();

  let zoomPrevio: Awaited<ReturnType<typeof crearZoomPrevioParaDocente>> | null =
    null;

  if (zoomAuto) {
    zoomPrevio = await crearZoomPrevioParaDocente({
      alumnoId: parsed.data.alumno_id,
      inicioAt,
      duracionMin: parsed.data.duracion_min,
    });
    if (!zoomPrevio.ok || !zoomPrevio.joinUrl) {
      return {
        ok: false,
        error:
          zoomPrevio.error ??
          "No se pudo generar el enlace de Zoom automáticamente. Reintentá o pegá un enlace manual.",
        message: null,
      };
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("agendar_clase", {
    p_alumno_id: parsed.data.alumno_id,
    p_inicio_at: inicioAt,
    p_duracion_min: parsed.data.duracion_min,
    p_modalidad: parsed.data.modalidad,
    p_ubicacion_o_url: (zoomPrevio?.joinUrl ?? manualUrl) || undefined,
  });

  if (error) {
    if (zoomPrevio?.snapshot) {
      await notificarCancelacionAppsScript(zoomPrevio.snapshot, false);
    }
    return { ok: false, error: mapDbError(error.message), message: null };
  }

  const res = data as { clase_id?: string; alerta_saldo_bajo?: boolean } | null;

  if (res?.clase_id) {
    if (zoomPrevio?.ok) {
      await guardarMetadatosZoomEnClase(res.clase_id, {
        joinUrl: zoomPrevio.joinUrl,
        meetingId: zoomPrevio.meetingId,
        numericId: zoomPrevio.numericId,
        passcode: zoomPrevio.passcode,
        calendarEventId: zoomPrevio.calendarEventId,
      });
    } else if (isZoomAppsScriptConfigured()) {
      await sincronizarReservaConAppsScript(res.clase_id, {
        skipZoomCreation: parsed.data.modalidad === "online" && Boolean(manualUrl),
      });
    }
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  revalidatePath("/portal/agendar");
  revalidatePath("/");

  const extraZoom = zoomPrevio?.ok ? " Reunión Zoom creada y aviso enviado por email." : "";
  return {
    ok: true,
    error: null,
    message: res?.alerta_saldo_bajo
      ? `Clase agendada (aviso: el alumno tiene saldo ≤ 0 h).${extraZoom}`
      : `Clase agendada correctamente.${extraZoom}`,
  };
}

export async function cancelarClaseDocenteAction(
  formData: FormData,
): Promise<void> {
  const claseId = String(formData.get("clase_id") ?? "");
  if (!claseId) return;

  const snapshot = isZoomAppsScriptConfigured()
    ? await obtenerContextoNotificacionClase(claseId)
    : null;

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancelar_clase", {
    p_clase_id: claseId,
    p_motivo: "Cancelada por el docente",
  });

  if (!error && snapshot) {
    await notificarCancelacionAppsScript(snapshot, false);
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  revalidatePath("/portal/agendar");
  revalidatePath("/");
}

export async function registrarPostClaseAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const claseId = String(formData.get("clase_id") ?? "");
  const estado = String(formData.get("estado") ?? "realizada");
  const tema = String(formData.get("tema_visto") ?? "").trim();
  const tarea = String(formData.get("tarea_asignada") ?? "").trim();
  const obsVisible = String(formData.get("observacion_visible") ?? "").trim();
  const notaInterna = String(formData.get("nota_interna") ?? "").trim();

  if (!claseId || (estado !== "realizada" && estado !== "ausente")) {
    return { ok: false, error: "Datos de clase inválidos.", message: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("registrar_post_clase", {
    p_clase_id: claseId,
    p_estado: estado,
    p_tema_visto: tema || "Clase completada",
    p_tarea_asignada: tarea || undefined,
    p_observacion_visible: obsVisible || undefined,
    p_nota_interna: notaInterna || undefined,
  });

  if (error) {
    return { ok: false, error: mapDbError(error.message), message: null };
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  return { ok: true, error: null, message: "Registro guardado y horas descontadas." };
}

export async function revertirCancelacionAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const claseId = String(formData.get("clase_id") ?? "");
  const motivo = String(formData.get("motivo") ?? "").trim();

  if (motivo.length < 5) {
    return {
      ok: false,
      error: "Indicá un motivo de al menos 5 caracteres.",
      message: null,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("revertir_cancelacion_tardia", {
    p_clase_id: claseId,
    p_motivo: motivo,
  });

  if (error) {
    return { ok: false, error: mapDbError(error.message), message: null };
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  return { ok: true, error: null, message: "Descuento revertido (RB-09)." };
}

export async function cargarPlanAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const alumnoId = String(formData.get("alumno_id") ?? "");
  const tipo = String(formData.get("tipo") ?? "pack") as
    | "suelta"
    | "pack"
    | "abono_mensual";
  const horas = Number(formData.get("horas") ?? 0);
  const precio = Number(formData.get("precio") ?? 0);

  if (!alumnoId || !Number.isFinite(horas) || horas <= 0) {
    return { ok: false, error: "Indicá una cantidad de horas válida.", message: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cargar_plan_alumno", {
    p_alumno_id: alumnoId,
    p_tipo: tipo,
    p_horas: horas,
    p_precio: Number.isFinite(precio) ? precio : 0,
  });

  if (error) {
    return { ok: false, error: mapDbError(error.message), message: null };
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  return { ok: true, error: null, message: `Se acreditaron ${horas} h al alumno.` };
}

export async function validarDomicilioAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const alumnoId = String(formData.get("alumno_id") ?? "");
  const direccion = String(formData.get("direccion") ?? "").trim();

  if (!alumnoId || direccion.length < 4) {
    return { ok: false, error: "Ingresá una dirección válida.", message: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("actualizar_domicilio_alumno", {
    p_alumno_id: alumnoId,
    p_direccion: direccion,
    p_validada: true,
  });

  if (error) {
    return { ok: false, error: mapDbError(error.message), message: null };
  }

  revalidatePath("/docente");
  return { ok: true, error: null, message: "Dirección validada para domicilio." };
}

export async function guardarDisponibilidadAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const bloquesRaw = String(formData.get("bloques_json") ?? "[]");
  const urlOnlineDefault = formData.has("url_online_default")
    ? String(formData.get("url_online_default") ?? "").trim()
    : undefined;

  let bloques: unknown;
  try {
    bloques = JSON.parse(bloquesRaw);
  } catch {
    return {
      ok: false,
      error: "No se pudieron leer las franjas horarias.",
      message: null,
    };
  }

  if (!Array.isArray(bloques)) {
    return {
      ok: false,
      error: "La lista de franjas horarias es inválida.",
      message: null,
    };
  }

  if (urlOnlineDefault && !urlOnlineDefault.startsWith("https://")) {
    return {
      ok: false,
      error: "El enlace online recurrente debe empezar con https://",
      message: null,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("guardar_disponibilidad_docente", {
    p_bloques: bloques as import("@/types/database").Json,
    p_url_online_default: urlOnlineDefault,
  });

  if (error) {
    return { ok: false, error: mapDbError(error.message), message: null };
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  revalidatePath("/portal/agendar");
  revalidatePath("/");

  return {
    ok: true,
    error: null,
    message: "Disponibilidad semanal actualizada.",
  };
}

export async function actualizarEnlaceClaseAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const claseId = String(formData.get("clase_id") ?? "");
  const url = String(formData.get("url") ?? "").trim();

  if (!claseId || !url.startsWith("https://")) {
    return {
      ok: false,
      error: "Ingresá un enlace válido que empiece con https://",
      message: null,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("actualizar_enlace_clase", {
    p_clase_id: claseId,
    p_url: url,
  });

  if (error) {
    return { ok: false, error: mapDbError(error.message), message: null };
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  revalidatePath("/portal/agendar");

  return {
    ok: true,
    error: null,
    message: "Enlace de videollamada guardado.",
  };
}

const asignarRecursoSchema = z.object({
  alumno_id: z.string().uuid("Elegí un alumno válido."),
  recurso_id: z.string().uuid("Elegí una mini-app válida."),
});

export async function asignarRecursoDocenteAction(
  _prev: DocenteActionState,
  formData: FormData,
): Promise<DocenteActionState> {
  const parsed = asignarRecursoSchema.safeParse({
    alumno_id: formData.get("alumno_id"),
    recurso_id: formData.get("recurso_id"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Revisá los datos de la asignación.",
      message: null,
    };
  }

  const supabase = await createClient();
  const { data: perfilData, error: perfilErr } = await supabase.rpc("mi_perfil");
  if (perfilErr || !perfilData || typeof perfilData !== "object") {
    return { ok: false, error: "Sesión no válida. Volvé a iniciar sesión.", message: null };
  }

  const perfil = perfilData as { id?: string; tenant_id?: string | null; rol?: string };
  if (
    !perfil.id ||
    !perfil.tenant_id ||
    (perfil.rol !== "docente" && perfil.rol !== "admin")
  ) {
    return { ok: false, error: "No tenés permiso para asignar mini-apps.", message: null };
  }

  const { error } = await supabase.from("asignaciones_recursos").insert({
    tenant_id: perfil.tenant_id,
    alumno_id: parsed.data.alumno_id,
    recurso_id: parsed.data.recurso_id,
    asignado_por: perfil.id,
  });

  if (error) {
    if (error.code === "23505" || error.message.includes("duplicate key")) {
      return {
        ok: false,
        error: "Ese alumno ya tiene asignada esa mini-app.",
        message: null,
      };
    }
    if (error.code === "42501") {
      return {
        ok: false,
        error: "No tenés permiso para asignar mini-apps a ese alumno.",
        message: null,
      };
    }
    return { ok: false, error: "No se pudo asignar la mini-app.", message: null };
  }

  revalidatePath("/docente/apps");
  revalidatePath("/portal/apps");
  revalidatePath("/portal");

  return {
    ok: true,
    error: null,
    message: "Mini-app asignada correctamente.",
  };
}

export async function quitarAsignacionDocenteAction(
  asignacionId: string,
): Promise<{ ok: boolean; error: string | null }> {
  const validId = z.string().uuid().safeParse(asignacionId);
  if (!validId.success) {
    return { ok: false, error: "Asignación inválida." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("asignaciones_recursos")
    .delete()
    .eq("id", validId.data);

  if (error) {
    return { ok: false, error: "No se pudo quitar la asignación." };
  }

  revalidatePath("/docente/apps");
  revalidatePath("/portal/apps");
  revalidatePath("/portal");

  return { ok: true, error: null };
}

export async function generarZoomClaseDocenteAction(claseId: string): Promise<{
  ok: boolean;
  joinUrl: string | null;
  error: string | null;
  message: string | null;
}> {
  const validId = z.string().uuid("Clase inválida.").safeParse(claseId);
  if (!validId.success) {
    return { ok: false, joinUrl: null, error: "Clase inválida.", message: null };
  }

  const sync = await sincronizarReservaConAppsScript(validId.data, {
    soloSiPendiente: true,
  });

  if (!sync.configurado) {
    return {
      ok: false,
      joinUrl: null,
      error: "Falta configurar ZOOM_APPS_SCRIPT_URL en este entorno.",
      message: null,
    };
  }

  if (!sync.ok || !sync.joinUrl?.startsWith("https://")) {
    return {
      ok: false,
      joinUrl: null,
      error:
        sync.error ??
        "No se pudo crear la reunión de Zoom automáticamente. Podés cargar el enlace manualmente.",
      message: null,
    };
  }

  revalidatePath("/docente");
  revalidatePath("/portal");
  revalidatePath("/portal/agendar");

  return {
    ok: true,
    joinUrl: sync.joinUrl,
    error: null,
    message: sync.emailEnviado
      ? "Reunión creada en Zoom Workspace y confirmación enviada por email."
      : "Esta clase ya tenía un enlace de Zoom configurado.",
  };
}
