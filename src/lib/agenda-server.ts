import "server-only";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./env";
import { cargarOcupadosGoogleCalendar } from "./google-calendar";
import type {
  AlumnoPortalOpcion,
  DisponibilidadPayload,
  DocenteOpcion,
  IntervaloOcupado,
} from "./almanaque";

export function obtenerAhoraMs(): number {
  return Date.now();
}

export interface PortalContextoAgendamiento {
  tenant_nombre: string;
  direccion_sede: string;
  buffer_traslado_min: number;
  minutos_cancelacion: number;
  tiene_url_online_default: boolean;
  alumnos: AlumnoPortalOpcion[];
  docentes: DocenteOpcion[];
  mis_ocupados: IntervaloOcupado[];
}

export interface DatosAgendaPortal {
  disponibilidad: DisponibilidadPayload;
  contexto: PortalContextoAgendamiento;
}

function crearDisponibilidadVacia(desde: string, hasta: string): DisponibilidadPayload {
  return {
    tenant_id: null,
    buffer_traslado_min: 30,
    minutos_cancelacion: 60,
    desde,
    hasta,
    docentes: [],
    disponibilidad: [],
    ocupados: [],
    feriados: [],
  };
}

function crearContextoVacio(): PortalContextoAgendamiento {
  return {
    tenant_nombre: "Tutorías Híbridas",
    direccion_sede: "La Blanqueada, Montevideo",
    buffer_traslado_min: 30,
    minutos_cancelacion: 60,
    tiene_url_online_default: false,
    alumnos: [],
    docentes: [],
    mis_ocupados: [],
  };
}

function normalizarDisponibilidad(
  raw: unknown,
  desde: string,
  hasta: string,
): DisponibilidadPayload {
  if (!raw || typeof raw !== "object") {
    return crearDisponibilidadVacia(desde, hasta);
  }
  const obj = raw as Partial<DisponibilidadPayload>;
  return {
    tenant_id: typeof obj.tenant_id === "string" ? obj.tenant_id : null,
    tenant_nombre: obj.tenant_nombre,
    zona_horaria: obj.zona_horaria,
    direccion_sede: obj.direccion_sede,
    buffer_traslado_min: Number(obj.buffer_traslado_min ?? 30),
    minutos_cancelacion: Number(obj.minutos_cancelacion ?? 60),
    desde: typeof obj.desde === "string" ? obj.desde : desde,
    hasta: typeof obj.hasta === "string" ? obj.hasta : hasta,
    docentes: Array.isArray(obj.docentes) ? obj.docentes : [],
    disponibilidad: Array.isArray(obj.disponibilidad) ? obj.disponibilidad : [],
    ocupados: Array.isArray(obj.ocupados) ? obj.ocupados : [],
    feriados: Array.isArray(obj.feriados) ? obj.feriados : [],
  };
}

function normalizarContexto(raw: unknown): PortalContextoAgendamiento {
  if (!raw || typeof raw !== "object") {
    return crearContextoVacio();
  }
  const obj = raw as Partial<PortalContextoAgendamiento>;
  return {
    tenant_nombre: obj.tenant_nombre ?? "Tutorías Híbridas",
    direccion_sede: obj.direccion_sede ?? "La Blanqueada, Montevideo",
    buffer_traslado_min: Number(obj.buffer_traslado_min ?? 30),
    minutos_cancelacion: Number(obj.minutos_cancelacion ?? 60),
    tiene_url_online_default: Boolean(obj.tiene_url_online_default),
    alumnos: Array.isArray(obj.alumnos)
      ? obj.alumnos.map((a) => ({
          ...a,
          saldo_horas: Number(a.saldo_horas ?? 0),
        }))
      : [],
    docentes: Array.isArray(obj.docentes) ? obj.docentes : [],
    mis_ocupados: Array.isArray(obj.mis_ocupados) ? obj.mis_ocupados : [],
  };
}

/**
 * Carga disponibilidad pública sanitizada (CERO PII) + bloques externos opcionales
 * de Google Calendar. Si Supabase no está configurado o falla, devuelve payload vacío.
 */
export async function cargarDisponibilidadPublica(
  desde: string,
  hasta: string,
): Promise<DisponibilidadPayload> {
  if (!isSupabaseConfigured()) {
    return crearDisponibilidadVacia(desde, hasta);
  }

  try {
    const supabase = await createClient();
    const [rpcRes, gcalRes] = await Promise.all([
      supabase.rpc("agenda_disponibilidad_publica", {
        p_desde: desde,
        p_hasta: hasta,
      }),
      cargarOcupadosGoogleCalendar(desde, hasta),
    ]);

    if (rpcRes.error) {
      return crearDisponibilidadVacia(desde, hasta);
    }

    const payload = normalizarDisponibilidad(rpcRes.data, desde, hasta);
    if (gcalRes.habilitado) {
      payload.google_calendar = {
        habilitado: true,
        sincronizado: gcalRes.sincronizado,
      };
      if (gcalRes.ocupados.length > 0) {
        payload.ocupados = [...payload.ocupados, ...gcalRes.ocupados];
      }
    }

    return payload;
  } catch {
    return crearDisponibilidadVacia(desde, hasta);
  }
}

/**
 * Carga disponibilidad del tenant actual y contexto seguro del alumno/tutor
 * para autogestionar reservas dentro de /portal.
 */
export async function cargarDatosAgendaPortal(
  desde: string,
  hasta: string,
): Promise<DatosAgendaPortal> {
  if (!isSupabaseConfigured()) {
    return {
      disponibilidad: crearDisponibilidadVacia(desde, hasta),
      contexto: crearContextoVacio(),
    };
  }

  try {
    const supabase = await createClient();
    const [dispRes, ctxRes, gcalRes] = await Promise.all([
      supabase.rpc("portal_disponibilidad", {
        p_desde: desde,
        p_hasta: hasta,
      }),
      supabase.rpc("portal_contexto_agendamiento"),
      cargarOcupadosGoogleCalendar(desde, hasta),
    ]);

    const disponibilidad = dispRes.error
      ? crearDisponibilidadVacia(desde, hasta)
      : normalizarDisponibilidad(dispRes.data, desde, hasta);

    if (gcalRes.habilitado) {
      disponibilidad.google_calendar = {
        habilitado: true,
        sincronizado: gcalRes.sincronizado,
      };
      if (gcalRes.ocupados.length > 0) {
        disponibilidad.ocupados = [...disponibilidad.ocupados, ...gcalRes.ocupados];
      }
    }

    const contexto = ctxRes.error
      ? crearContextoVacio()
      : normalizarContexto(ctxRes.data);

    return { disponibilidad, contexto };
  } catch {
    return {
      disponibilidad: crearDisponibilidadVacia(desde, hasta),
      contexto: crearContextoVacio(),
    };
  }
}
