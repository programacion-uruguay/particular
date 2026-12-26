import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Code2, Layers } from "lucide-react";
import { getMiPerfil } from "@/lib/auth/guards";
import { MINI_APPS_CATALOGO } from "@/lib/mini-apps";
import { MiniAppsCatalogo } from "@/components/apps/MiniAppsCatalogo";

export default async function PublicMiniAppsPage() {
  await cookies();
  const perfil = await getMiPerfil().catch(() => null);
  const apps = MINI_APPS_CATALOGO.map((app) => ({ ...app, recursoId: null }));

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
              href="/"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Inicio
            </Link>
            <Link
              href={
                perfil
                  ? perfil.rol === "docente" || perfil.rol === "admin"
                    ? "/docente/apps"
                    : "/portal/apps"
                  : "/login"
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white whitespace-nowrap transition hover:bg-accent-hover"
            >
              {perfil ? "Ir a mi portal" : "Ingresar al portal"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="mb-8 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
            <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            {apps.length} laboratorios interactivos · Sin instalación
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Mini-apps interactivas
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            Explorá gratis los visualizadores de algoritmos, cartas españolas, estructuras
            de datos (TADs), PseudoUY y herramientas que usamos en clase.
          </p>
        </header>

        <MiniAppsCatalogo apps={apps} basePath="/mini-apps" />
      </main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
          <p>Tutorías Híbridas · Programación y Robótica · Montevideo</p>
          <Link href="/" className="font-medium text-foreground hover:underline">
            ← Volver a la portada
          </Link>
        </div>
      </footer>
    </div>
  );
}
