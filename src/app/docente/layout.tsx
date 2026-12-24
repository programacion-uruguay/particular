import Link from "next/link";
import {
  CalendarDays,
  Code2,
  Layers,
  LogOut,
  Users,
} from "lucide-react";
import { requireStaff } from "@/lib/auth/guards";
import { ZONA_HORARIA } from "@/lib/time";

export default async function DocenteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const perfil = await requireStaff();
  const etiquetaRol = perfil.rol === "admin" ? "Admin" : "Docente";

  return (
    <div className="min-h-screen flex flex-col pb-16 sm:pb-0">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/docente"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground text-background"
              aria-label="Inicio del panel docente"
            >
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </Link>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-foreground">
                {perfil.tenant_nombre ?? "Academia"}
              </p>
              <p className="text-xs text-muted">
                {perfil.nombre_completo || perfil.email} · {etiquetaRol}
              </p>
            </div>
          </div>

          <nav
            aria-label="Navegación docente"
            className="hidden items-center gap-1 sm:flex"
          >
            <Link
              href="/docente"
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-muted px-3 py-1.5 text-sm font-medium text-foreground"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Agenda
            </Link>
            <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted/70">
              <Users className="h-4 w-4" aria-hidden="true" />
              Alumnos
              <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium">
                F2
              </span>
            </span>
            <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted/70">
              <Layers className="h-4 w-4" aria-hidden="true" />
              Recursos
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="hidden border-t border-border py-4 text-center text-xs text-muted sm:block">
        Zona horaria oficial: <span className="font-mono">{ZONA_HORARIA}</span> · Moneda base:{" "}
        <span className="font-mono">UYU</span>
      </footer>

      {/* Navegación inferior móvil */}
      <nav
        aria-label="Navegación móvil docente"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-surface sm:hidden"
      >
        <Link
          href="/docente"
          className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium text-accent"
        >
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          Agenda
        </Link>
        <span className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted/60">
          <Users className="h-4 w-4" aria-hidden="true" />
          Alumnos (F2)
        </span>
        <span className="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs text-muted/60">
          <Layers className="h-4 w-4" aria-hidden="true" />
          Apps (F4)
        </span>
      </nav>
    </div>
  );
}
