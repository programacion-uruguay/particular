import { redirect } from "next/navigation";
import { Layers } from "lucide-react";
import {
  necesitaCompletarRegistroAlumno,
  requirePortal,
} from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { combinarCatalogoConRecursosDB } from "@/lib/mini-apps";
import {
  MiniAppsCatalogo,
  type AsignacionPortalUI,
} from "@/components/apps/MiniAppsCatalogo";

export default async function PortalAppsPage() {
  const perfil = await requirePortal();

  if (necesitaCompletarRegistroAlumno(perfil)) {
    redirect("/portal/completar-perfil");
  }

  const supabase = await createClient();

  const [recursosRes, asignacionesRes] = await Promise.all([
    supabase
      .from("recursos_apps")
      .select("id, titulo, descripcion, url_o_ruta, categoria, activo")
      .eq("tipo", "mini_app")
      .eq("activo", true)
      .order("creado_en", { ascending: true }),
    supabase.rpc("portal_asignaciones_recursos"),
  ]);

  const apps = combinarCatalogoConRecursosDB(recursosRes.data ?? []);
  const asignaciones: AsignacionPortalUI[] = (asignacionesRes.data ?? []).map((a) => ({
    asignacion_id: a.asignacion_id,
    alumno_id: a.alumno_id,
    alumno_nombre: a.alumno_nombre,
    recurso_id: a.recurso_id,
    titulo: a.titulo,
    descripcion: a.descripcion,
    url_o_ruta: a.url_o_ruta,
    categoria: a.categoria,
    estado: a.estado,
    asignado_en: a.asignado_en,
    ultima_interaccion_en: a.ultima_interaccion_en,
  }));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Laboratorio interactivo · Entorno aislado
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Mini-apps educativas</h1>
          <p className="mt-1 text-sm text-muted">
            Practicá algoritmos, estructuras de datos, PSeInt y sistemas numéricos directo desde tu navegador.
          </p>
        </div>
      </header>

      <MiniAppsCatalogo
        apps={apps}
        basePath="/portal/apps"
        asignaciones={asignaciones}
        mostrarNombreAlumno={perfil.rol === "tutor"}
      />
    </div>
  );
}
