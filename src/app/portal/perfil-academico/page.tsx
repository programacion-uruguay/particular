import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, GraduationCap, Mail, Pencil, User } from "lucide-react";
import {
  necesitaCompletarRegistroAlumno,
  requirePortal,
} from "@/lib/auth/guards";
import { parsearCursosGuardados } from "@/lib/catalogos/uruguay-educacion";

export default async function PerfilAcademicoPage() {
  const perfil = await requirePortal();

  if (necesitaCompletarRegistroAlumno(perfil)) {
    redirect("/portal/completar-perfil");
  }

  const cursos = parsearCursosGuardados(perfil.curso);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/portal"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver al inicio del portal
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Perfil académico</h1>
          <p className="mt-1 text-sm text-muted">
            Tu información de estudio y datos de cuenta registrados en el portal.
          </p>
        </div>

        {perfil.rol === "alumno" ? (
          <Link
            href="/portal/completar-perfil"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground whitespace-nowrap transition hover:bg-surface-muted"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Editar instituto / cursos
          </Link>
        ) : null}
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
          <User className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Datos de usuario</span>
        </div>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted">Nombre</dt>
            <dd className="mt-0.5 text-sm font-semibold text-foreground">
              {perfil.nombre_completo || "Sin nombre"}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-muted">
              <Mail className="h-3 w-3" aria-hidden="true" />
              Email
            </dt>
            <dd className="mt-0.5 font-mono text-sm text-foreground">
              {perfil.email}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
          <GraduationCap className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Tu perfil académico</span>
        </div>

        {perfil.instituto || perfil.carrera || cursos.length > 0 ? (
          <dl className="mt-4 grid gap-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Instituto</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground">
                {perfil.instituto || "Sin especificar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Carrera / Nivel</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground">
                {perfil.carrera || "Sin especificar"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Cursos / Materias</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {cursos.length > 0 ? (
                  cursos.map((c) => (
                    <span
                      key={c}
                      className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
                    >
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted">Sin cursos cargados</span>
                )}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-4 rounded-xl bg-surface-muted px-4 py-4 text-sm text-muted">
            Todavía no cargaste tu instituto ni tus materias.
          </p>
        )}
      </section>
    </div>
  );
}
