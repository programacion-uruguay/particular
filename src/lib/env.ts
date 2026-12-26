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

/**
 * URL del Web App de Google Apps Script para crear reuniones Zoom reales,
 * registrar eventos en Google Calendar, enviar avisos por email y leer
 * disponibilidad ocupada externa.
 */
export function getZoomAppsScriptUrl(): string | null {
  const raw =
    process.env.ZOOM_APPS_SCRIPT_URL?.trim() ||
    process.env.GOOGLE_CALENDAR_AVAILABILITY_URL?.trim() ||
    "";
  return raw.startsWith("https://") ? raw : null;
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
