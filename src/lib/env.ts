export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isAdminSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export const DEFAULT_ZOOM_APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbzMFsDSbka8IqY3eP6k3zx_m7DeSr08T8J0Odpe1QOJExeGl7ze-N1UMQBwpSj4rbAW1w/exec";

/**
 * URL del Web App de Google Apps Script para crear reuniones Zoom reales,
 * registrar eventos en Google Calendar, enviar avisos por email y leer
 * disponibilidad ocupada externa.
 */
export function getZoomAppsScriptUrl(): string | null {
  const configured =
    process.env.ZOOM_APPS_SCRIPT_URL?.trim() ||
    process.env.GOOGLE_CALENDAR_AVAILABILITY_URL?.trim() ||
    "";

  if (configured === "off" || configured === "disabled") {
    return null;
  }

  if (configured.startsWith("https://")) {
    return configured;
  }

  if (
    process.env.NODE_ENV !== "production" &&
    (configured.startsWith("http://127.0.0.1:") ||
      configured.startsWith("http://localhost:"))
  ) {
    return configured;
  }

  if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
    return DEFAULT_ZOOM_APPS_SCRIPT_URL;
  }

  return null;
}

export function isZoomAppsScriptConfigured(): boolean {
  return getZoomAppsScriptUrl() !== null;
}

export function getTeacherNotificationEmail(): string {
  return (
    process.env.TEACHER_NOTIFICATION_EMAIL?.trim() ||
    "carlosalesanchez@gmail.com"
  );
}

export const DEFAULT_ZOOM_HOST_EMAIL =
  "carlos.sanchez@estudiantes.utec.edu.uy";

export function getZoomHostEmail(): string {
  return process.env.ZOOM_HOST_EMAIL?.trim() || DEFAULT_ZOOM_HOST_EMAIL;
}

/**
 * Resuelve la URL pública del sitio sin barra final.
 * Funciona en local, en Vercel Production y en previews automáticos.
 */
export function getSiteUrl(): string {
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    "http://localhost:3000";

  return candidate.replace(/\/+$/, "");
}
