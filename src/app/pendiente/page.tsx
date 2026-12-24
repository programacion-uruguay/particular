import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { requireAuthenticated, rutaInicioPorRol } from "@/lib/auth/guards";

export default async function PendientePage() {
  const perfil = await requireAuthenticated();

  if (perfil && perfil.activo && perfil.rol !== "pendiente") {
    redirect(rutaInicioPorRol(perfil));
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-xs sm:p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700">
          <Clock className="h-6 w-6" aria-hidden="true" />
        </span>

        <h1 className="mt-5 text-xl font-bold tracking-tight">
          Esperando aprobación
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          Tu cuenta{" "}
          <span className="font-mono text-xs text-foreground">
            {perfil?.email ?? "actual"}
          </span>{" "}
          fue registrada correctamente, pero todavía no está habilitada.
        </p>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-surface-muted p-4 text-left text-xs text-muted">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>
            Por seguridad y privacidad de los alumnos menores, las cuentas nuevas no
            tienen acceso a clases, saldos ni perfiles hasta que el administrador les
            asigne su rol y academia.
          </span>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/pendiente"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Volver a verificar
          </Link>

          <form action="/logout" method="post" className="flex-1">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-background transition hover:opacity-90"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
