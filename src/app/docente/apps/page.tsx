import { Layers } from "lucide-react";
import { requireStaff } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { combinarCatalogoConRecursosDB } from "@/lib/mini-apps";
import { MiniAppsCatalogo } from "@/components/apps/MiniAppsCatalogo";
import {
  AsignarAppsDocentePanel,
  type AsignacionDocenteUI,
} from "@/components/docente/AsignarAppsDocentePanel";

export default async function DocenteAppsPage() {
  await requireStaff();
  const supabase = await createClient();

  const [recursosRes, alumnosRes, asignacionesRes] = await Promise.all([
    supabase
      .from("recursos_apps")
      .select("id, titulo, descripcion, url_o_ruta, categoria, activo")
      .eq("tipo", "mini_app")
      .eq("activo", true)
      .order("titulo", { ascending: true }),
    supabase
      .from("alumnos")
      .select("id, nombre_completo")
      .eq("activo", true)
      .order("nombre_completo", { ascending: true }),
    supabase
      .from("asignaciones_recursos")
      .select(
        "id, estado, asignado_en, alumnos(nombre_completo), recursos_apps(titulo, url_o_ruta)",
      )
      .order("asignado_en", { ascending: false })
      .limit(50),
  ]);

  const recursos = recursosRes.data ?? [];
  const apps = combinarCatalogoConRecursosDB(recursos);
  const alumnos = alumnosRes.data ?? [];

  const asignaciones: AsignacionDocenteUI[] = (asignacionesRes.data ?? []).map((row) => ({
    id: row.id,
    alumno_nombre: row.alumnos?.nombre_completo ?? "Alumno",
    recurso_titulo: row.recursos_apps?.titulo ?? "Mini-app",
    estado: row.estado,
    asignado_en: row.asignado_en,
  }));

  return (
    <div className="space-y-8">
      <header>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Recursos para clases en vivo y práctica
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Mini-apps y asignaciones</h1>
        <p className="mt-1 text-sm text-muted">
          Abrí cualquier visualizador en pantalla completa para compartir por Zoom o recomendáselo a tus alumnos.
        </p>
      </header>

      <AsignarAppsDocentePanel
        alumnos={alumnos}
        recursos={recursos.map((r) => ({
          id: r.id,
          titulo: r.titulo,
          categoria: r.categoria,
        }))}
        asignaciones={asignaciones}
      />

      <div className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Catálogo completo ({apps.length} mini-apps)
        </h2>
        <MiniAppsCatalogo apps={apps} basePath="/docente/apps" />
      </div>
    </div>
  );
}
