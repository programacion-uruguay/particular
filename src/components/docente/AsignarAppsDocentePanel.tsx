"use client";

import { useActionState, useState, useTransition } from "react";
import { CheckCircle2, Clock, PlayCircle, Plus, Trash2 } from "lucide-react";
import {
  asignarRecursoDocenteAction,
  quitarAsignacionDocenteAction,
  type DocenteActionState,
} from "@/app/docente/actions";
import type { EstadoRecurso } from "@/components/apps/MiniAppsCatalogo";

export interface AlumnoSimple {
  id: string;
  nombre_completo: string;
}

export interface RecursoAsignable {
  id: string;
  titulo: string;
  categoria: string | null;
}

export interface AsignacionDocenteUI {
  id: string;
  alumno_nombre: string;
  recurso_titulo: string;
  estado: EstadoRecurso;
  asignado_en: string;
}

const ESTADO_BADGE: Record<EstadoRecurso, { label: string; clase: string }> = {
  pendiente: {
    label: "Pendiente",
    clase: "border-amber-200 bg-amber-50 text-amber-800",
  },
  en_curso: {
    label: "En curso",
    clase: "border-blue-200 bg-blue-50 text-blue-700",
  },
  completado: {
    label: "Completada",
    clase: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
};

const INITIAL_STATE: DocenteActionState = { ok: false, error: null, message: null };

interface AsignarAppsDocentePanelProps {
  alumnos: AlumnoSimple[];
  recursos: RecursoAsignable[];
  asignaciones: AsignacionDocenteUI[];
}

export function AsignarAppsDocentePanel({
  alumnos,
  recursos,
  asignaciones,
}: AsignarAppsDocentePanelProps) {
  const [state, formAction, isSubmitting] = useActionState(
    asignarRecursoDocenteAction,
    INITIAL_STATE,
  );
  const [quitarError, setQuitarError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const handleQuitar = (asignacionId: string) => {
    setQuitarError(null);
    setPendingDeleteId(asignacionId);
    startDelete(async () => {
      const res = await quitarAsignacionDocenteAction(asignacionId);
      setPendingDeleteId(null);
      if (!res.ok) {
        setQuitarError(res.error ?? "No se pudo quitar la asignación.");
      }
    });
  };

  return (
    <section
      aria-labelledby="asignar-apps-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="asignar-apps-heading" className="text-base font-semibold text-foreground sm:text-lg">
            Recomendar mini-apps a un alumno
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Las mini-apps asignadas aparecen destacadas en el portal del alumno y su tutor.
          </p>
        </div>
        <span className="rounded-full bg-surface-muted px-2.5 py-1 font-mono text-xs text-muted">
          {asignaciones.length} activas
        </span>
      </div>

      {alumnos.length === 0 || recursos.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-background/60 p-4 text-xs text-muted">
          Necesitás al menos un alumno activo y recursos cargados para crear asignaciones.
        </p>
      ) : (
        <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor="asignar-alumno-id"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Alumno
            </label>
            <select
              id="asignar-alumno-id"
              name="alumno_id"
              required
              defaultValue={alumnos[0]?.id}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              {alumnos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre_completo}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="asignar-recurso-id"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Mini-app
            </label>
            <select
              id="asignar-recurso-id"
              name="recurso_id"
              required
              defaultValue={recursos[0]?.id}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              {recursos.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.titulo} {r.categoria ? `(${r.categoria})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? "Asignando..." : "Asignar al alumno"}
            </button>
          </div>
        </form>
      )}

      {state.error ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.ok && state.message ? (
        <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {state.message}
        </p>
      ) : null}
      {quitarError ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {quitarError}
        </p>
      ) : null}

      <div className="mt-5 border-t border-border pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
          Asignaciones vigentes
        </h3>

        {asignaciones.length === 0 ? (
          <p className="mt-2 text-xs text-muted">
            Todavía no asignaste mini-apps a ningún alumno.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-background/40">
            {asignaciones.map((item) => {
              const badge = ESTADO_BADGE[item.estado];
              const EstadoIcon =
                item.estado === "completado"
                  ? CheckCircle2
                  : item.estado === "en_curso"
                    ? PlayCircle
                    : Clock;
              const eliminando = isDeleting && pendingDeleteId === item.id;

              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.recurso_titulo}
                    </p>
                    <p className="text-xs text-muted">Alumno: {item.alumno_nombre}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.clase}`}
                    >
                      <EstadoIcon className="h-3 w-3" aria-hidden="true" />
                      {badge.label}
                    </span>

                    <button
                      type="button"
                      disabled={eliminando}
                      onClick={() => handleQuitar(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-red-700 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                      title="Quitar asignación"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Quitar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
