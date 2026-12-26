import "server-only";
import type { GoogleCalendarEstado, IntervaloOcupado } from "./almanaque";

export interface ResultadoGoogleCalendar extends GoogleCalendarEstado {
  ocupados: IntervaloOcupado[];
}

interface AppsScriptBusyItem {
  start?: string;
  end?: string;
}

interface AppsScriptResponse {
  ok?: boolean;
  busy?: AppsScriptBusyItem[];
}

/**
 * Sincronización opcional server-side contra el Web App de Google Apps Script.
 * Si GOOGLE_CALENDAR_AVAILABILITY_URL no está configurada, devuelve no-op.
 * Nunca expone títulos ni correos: solo intervalos ocupados globales (docente_id: null).
 */
export async function cargarOcupadosGoogleCalendar(
  desde: string,
  hasta: string,
): Promise<ResultadoGoogleCalendar> {
  const baseUrl = process.env.GOOGLE_CALENDAR_AVAILABILITY_URL?.trim();
  if (!baseUrl || !baseUrl.startsWith("https://")) {
    return { habilitado: false, sincronizado: false, ocupados: [] };
  }

  try {
    const url = new URL(baseUrl);
    url.searchParams.set("action", "availability");
    url.searchParams.set("from", desde);
    url.searchParams.set("to", hasta);

    const res = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      return { habilitado: true, sincronizado: false, ocupados: [] };
    }

    const json = (await res.json()) as AppsScriptResponse;
    if (!json.ok || !Array.isArray(json.busy)) {
      return { habilitado: true, sincronizado: false, ocupados: [] };
    }

    const ocupados: IntervaloOcupado[] = [];
    for (const item of json.busy) {
      if (typeof item?.start === "string" && typeof item?.end === "string") {
        const sMs = new Date(item.start).getTime();
        const eMs = new Date(item.end).getTime();
        if (Number.isFinite(sMs) && Number.isFinite(eMs) && eMs > sMs) {
          ocupados.push({
            docente_id: null,
            inicio_at: item.start,
            fin_at: item.end,
          });
        }
      }
    }

    return { habilitado: true, sincronizado: true, ocupados };
  } catch {
    return { habilitado: true, sincronizado: false, ocupados: [] };
  }
}
