import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowRight, Code2 } from "lucide-react";
import { getMiPerfil } from "@/lib/auth/guards";
import {
  buscarMiniAppPorSlug,
  construirUrlIframeMiniApp,
} from "@/lib/mini-apps";
import { MiniAppViewer } from "@/components/apps/MiniAppViewer";

export default async function PublicMiniAppViewerPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  await cookies();
  const { slug } = await params;
  const { tab } = await searchParams;
  const app = buscarMiniAppPorSlug(slug);
  if (!app) {
    notFound();
  }

  const perfil = await getMiPerfil().catch(() => null);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground text-background">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base sm:text-lg">Tutorías Híbridas</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/mini-apps"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Todas las mini-apps
            </Link>
            <Link
              href={
                perfil
                  ? perfil.rol === "docente" || perfil.rol === "admin"
                    ? `/docente/apps/${app.slug}`
                    : `/portal/apps/${app.slug}`
                  : "/login"
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white whitespace-nowrap transition hover:bg-accent-hover"
            >
              {perfil ? "Abrir en mi portal" : "Ingresar al portal"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <MiniAppViewer
          app={app}
          iframeSrc={construirUrlIframeMiniApp(app, tab)}
          basePath="/mini-apps"
        />
      </main>
    </div>
  );
}
