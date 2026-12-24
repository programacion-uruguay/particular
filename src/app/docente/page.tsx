import {
  AlertTriangle,
  Building2,
  CalendarClock,
  Home,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import { requireStaff } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { formatearFechaHoraUY } from "@/lib/time";
import { formatearHoras } from "@/lib/money";

const MODALIDAD_META = {
  online: { label: "Online", icono: Video, clase: "bg-blue-50 text-blue-700 border-blue-200" },
  sede: { label: "La Blanqueada", icono: Building2, clase: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  domicilio: { label: "Domicilio", icono: Home, clase: "bg-amber-50 text-amber-700 border-amber-200" },
} as const;

export default async function DocenteDashboardPage() {
  const perfil = await requireStaff();
  const supabase = await createClient();

  const [alumnosRes, clasesRes, saldosRes, pendientesRes] = await Promise.all([
    supabase
      .from("alumnos")
      .select("id, nombre_completo, es_menor, activo", { count: "exact" })
      .order("nombre_completo", { ascending: true }),
    supabase
      .from("clases")
      .select("id, inicio_at, fin_at, modalidad, buffer_traslado_min, alumnos(nombre_completo)")
      .eq("estado", "agendada")
      .gte("inicio_at", new Date().toISOString())
      .order("inicio_at", { ascending: true })
      .limit(5),
    supabase.from("vista_saldos_alumnos").select("alumno_id, saldo_horas"),
    perfil.rol === "admin"
      ? supabase
          .from("perfiles")
          .select("id", { count: "exact", head: true })
          .eq("rol", "pendiente")
      : Promise.resolve({ count: 0 }),
  ]);

  const alumnos = alumnosRes.data ?? [];
  const proximasClases = clasesRes.data ?? [];
  const saldos = saldosRes.data ?? [];
  const saldoPorAlumno = new Map(
    saldos.map((s) => [s.alumno_id, Number(s.saldo_horas ?? 0)]),
  );
  const alumnosSaldoBajo = alumnos.filter(
    (a) => (saldoPorAlumno.get(a.id) ?? 0) <= 1,
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Hola, {perfil.nombre_completo || perfil.email}
        </h1>
        <p className="text-sm text-muted">
          {perfil.rol === "admin"
            ? "Vista completa de la academia. "
            : "Mostrando únicamente tus alumnos y clases asignadas. "}
          Cimientos de seguridad y RLS activos (Fase 1).
        </p>
      </div>

      {/* Métricas principales */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-medium uppercase tracking-wide">
              Alumnos visibles
            </span>
            <Users className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold">{alumnosRes.count ?? 0}</p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-medium uppercase tracking-wide">
              Próximas clases
            </span>
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold">{proximasClases.length}</p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-medium uppercase tracking-wide">
              Saldo ≤ 1 h
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${alumnosSaldoBajo > 0 ? "text-amber-600" : ""}`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-3 text-3xl font-bold">{alumnosSaldoBajo}</p>
        </article>

        {perfil.rol === "admin" ? (
          <article className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-medium uppercase tracking-wide">
                Pendientes de aprobar
              </span>
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold">{pendientesRes.count ?? 0}</p>
          </article>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Próximas clases */}
        <section className="rounded-2xl border border-border bg-surface p-5 lg:col-span-7">
          <h2 className="text-base font-semibold">Próximas clases agendadas</h2>
          <p className="mt-1 text-xs text-muted">
            Horario en America/Montevideo. La agenda semanal, post-clase y RB-09 llegan en Fase 2.
          </p>

          {proximasClases.length === 0 ? (
            <p className="mt-6 rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
              No tenés clases futuras agendadas por el momento.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {proximasClases.map((clase) => {
                const meta = MODALIDAD_META[clase.modalidad];
                const Icon = meta.icono;
                const alumnoObj = Array.isArray(clase.alumnos)
                  ? clase.alumnos[0]
                  : clase.alumnos;

                return (
                  <li
                    key={clase.id}
                    className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {alumnoObj?.nombre_completo ?? "Alumno"}
                      </p>
                      <p className="font-mono text-xs text-muted">
                        {formatearFechaHoraUY(clase.inicio_at)}
                        {clase.buffer_traslado_min > 0
                          ? ` · Buffer ±${clase.buffer_traslado_min} min`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.clase}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {meta.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Saldos de alumnos */}
        <section className="rounded-2xl border border-border bg-surface p-5 lg:col-span-5">
          <h2 className="text-base font-semibold">Saldos de tus alumnos</h2>
          <p className="mt-1 text-xs text-muted">
            Calculados desde <code className="font-mono">vista_saldos_alumnos</code> (ledger inmutable).
          </p>

          {alumnos.length === 0 ? (
            <p className="mt-6 rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
              Aún no tenés alumnos asignados.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {alumnos.map((alumno) => {
                const saldo = saldoPorAlumno.get(alumno.id) ?? 0;
                const bajo = saldo <= 1;
                return (
                  <li
                    key={alumno.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {alumno.nombre_completo}
                      </p>
                      <p className="text-xs text-muted">
                        {alumno.es_menor ? "Menor de edad" : "Mayor de edad"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-xs font-semibold ${
                        bajo
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {formatearHoras(saldo)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
