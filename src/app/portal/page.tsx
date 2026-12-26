import Link from "next/link";
import { redirect } from "next/navigation";
import { GraduationCap, Pencil, ShieldCheck, Wallet } from "lucide-react";
import {
  necesitaCompletarRegistroAlumno,
  requirePortal,
} from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { formatearHoras } from "@/lib/money";
import { formatearFechaHoraUY } from "@/lib/time";
import { parsearCursosGuardados } from "@/lib/catalogos/uruguay-educacion";

export default async function PortalHomePage() {
  const perfil = await requirePortal();

  if (necesitaCompletarRegistroAlumno(perfil)) {
    redirect("/portal/completar-perfil");
  }

  const supabase = await createClient();

  // Privacidad de menores: el portal lee solo vista_saldos_alumnos (nunca alumnos ni clases directo).
  const { data: saldos } = await supabase
    .from("vista_saldos_alumnos")
    .select("alumno_id, saldo_horas, ultimo_movimiento_en")
    .order("saldo_horas", { ascending: false });

  const listaSaldos = saldos ?? [];
  const cursos = parsearCursosGuardados(perfil.curso);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Hola, {perfil.nombre_completo || perfil.email}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {perfil.rol === "tutor"
              ? "Resumen de horas de los alumnos vinculados a tu cuenta."
              : "Resumen de tu saldo de horas y datos de estudio."}
          </p>
        </div>

        {perfil.rol === "alumno" ? (
          <Link
            href="/portal/completar-perfil"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition hover:bg-surface-muted"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Editar instituto / cursos
          </Link>
        ) : null}
      </div>

      {perfil.rol === "alumno" && perfil.instituto ? (
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
            <GraduationCap className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>Tu perfil académico</span>
          </div>
          <dl className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Instituto</dt>
              <dd className="text-sm font-semibold text-foreground">
                {perfil.instituto}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Carrera / Nivel</dt>
              <dd className="text-sm font-semibold text-foreground">
                {perfil.carrera}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Cursos / Materias</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {cursos.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
                  >
                    {c}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2">
        {listaSaldos.length === 0 ? (
          <article className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted sm:col-span-2">
            Todavía no hay movimientos de horas cargados para tu cuenta.
          </article>
        ) : (
          listaSaldos.map((item, idx) => {
            const saldo = Number(item.saldo_horas ?? 0);
            const bajo = saldo <= 1;
            const etiqueta =
              perfil.rol === "alumno"
                ? perfil.nombre_completo || "Tu saldo"
                : `Alumno vinculado #${idx + 1}`;

            return (
              <article
                key={item.alumno_id ?? idx}
                className="rounded-2xl border border-border bg-surface p-6"
              >
                <div className="flex items-center justify-between gap-2 text-muted">
                  <span className="text-xs font-medium uppercase tracking-wide">
                    {etiqueta}
                  </span>
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </div>

                <p className="mt-3 font-mono text-3xl font-bold text-foreground">
                  {formatearHoras(saldo)}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-medium ${
                      bajo
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {bajo ? "Saldo bajo (≤ 1 h)" : "Saldo disponible"}
                  </span>
                  {item.ultimo_movimiento_en ? (
                    <span className="text-muted">
                      Actualizado: {formatearFechaHoraUY(item.ultimo_movimiento_en)}
                    </span>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-border bg-surface-muted/60 p-5 text-sm text-muted">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <p>
          Por privacidad de menores, este portal nunca consulta las tablas internas de{" "}
          <span className="font-mono text-xs text-foreground">clases</span> ni{" "}
          <span className="font-mono text-xs text-foreground">alumnos</span> directamente.
          En la Fase 3 se activarán las funciones seguras para ver tu próxima clase,
          cancelar/reprogramar y recorrer el historial continuo.
        </p>
      </section>
    </div>
  );
}
