import Link from "next/link";
import { Code2, LogOut } from "lucide-react";
import { requireStaff } from "@/lib/auth/guards";
import { ZONA_HORARIA } from "@/lib/time";
import { DocenteNavDesktop, DocenteNavMobile } from "@/components/docente/DocenteNav";

export default async function DocenteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const perfil = await requireStaff();
  const etiquetaRol = perfil.rol === "admin" ? "Admin" : "Docente";

  return (
    <div className="min-h-screen flex flex-col pb-16 sm:pb-0">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/docente"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25 transition hover:scale-105"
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

          <DocenteNavDesktop />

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

      <DocenteNavMobile />
    </div>
  );
}
