import Link from "next/link";
import {
  Code2,
  History,
  Home,
  Layers,
  LogOut,
} from "lucide-react";
import { requirePortal } from "@/lib/auth/guards";
import { ZONA_HORARIA } from "@/lib/time";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const perfil = await requirePortal();
  const etiquetaRol = perfil.rol === "tutor" ? "Tutor" : "Alumno";

  return (
    <div className="min-h-screen flex flex-col pb-16 sm:pb-0">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white"
              aria-label="Inicio del portal"
            >
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </Link>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">
                {perfil.tenant_nombre ?? "Portal de Tutorías"}
              </p>
              <p className="text-xs text-muted">
                {perfil.nombre_completo || perfil.email} · {etiquetaRol}
              </p>
            </div>
          </div>

          <nav
            aria-label="Navegación del portal"
            className="hidden items-center gap-1 sm:flex"
          >
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-muted px-3 py-1.5 text-sm font-medium text-foreground"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Inicio
            </Link>
            <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted/70">
              <History className="h-4 w-4" aria-hidden="true" />
              Historial
              <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium">
                F3
              </span>
            </span>
            <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted/70">
              <Layers className="h-4 w-4" aria-hidden="true" />
              Mini-apps
              <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium">
                F4
              </span>
            </span>
          </nav>

          <form action="/logout" method="post">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Salir
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="hidden border-t border-border py-4 text-center text-xs text-muted sm:block">
        Horarios en <span className="font-mono">{ZONA_HORARIA}</span> · Tus datos
        personales están protegidos por políticas de privacidad.
      </footer>

      <nav
        aria-label="Navegación móvil del portal"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface sm:hidden"
      >
        <Link
          href="/portal"
          className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium text-accent"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Inicio
        </Link>
        <span className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted/60">
          <History className="h-4 w-4" aria-hidden="true" />
          Historial (F3)
        </span>
        <span className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted/60">
          <Layers className="h-4 w-4" aria-hidden="true" />
          Apps (F4)
        </span>
      </nav>
    </div>
  );
}
