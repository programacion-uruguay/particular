import { notFound, redirect } from "next/navigation";
import {
  necesitaCompletarRegistroAlumno,
  requirePortal,
} from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import {
  buscarMiniAppPorSlug,
  construirUrlIframeMiniApp,
  slugDesdeRutaMiniApp,
} from "@/lib/mini-apps";
import { MiniAppViewer } from "@/components/apps/MiniAppViewer";

export default async function PortalAppViewerPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const perfil = await requirePortal();

  if (necesitaCompletarRegistroAlumno(perfil)) {
    redirect("/portal/completar-perfil");
  }

  const { slug } = await params;
  const { tab } = await searchParams;
  const app = buscarMiniAppPorSlug(slug);
  if (!app) {
    notFound();
  }

  const supabase = await createClient();
  const { data: asignaciones } = await supabase.rpc("portal_asignaciones_recursos");
  const asig = (asignaciones ?? []).find(
    (item) => slugDesdeRutaMiniApp(item.url_o_ruta) === app.slug,
  );

  return (
    <MiniAppViewer
      app={app}
      iframeSrc={construirUrlIframeMiniApp(app, tab)}
      basePath="/portal/apps"
      asignacion={
        asig
          ? {
              asignacion_id: asig.asignacion_id,
              estado: asig.estado,
            }
          : null
      }
    />
  );
}
