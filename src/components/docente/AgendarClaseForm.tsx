"use client";

import { useActionState, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Home,
  Loader2,
  Video,
} from "lucide-react";
import {
  agendarClaseAction,
  type DocenteActionState,
} from "@/app/docente/actions";
import { formatearHoras } from "@/lib/money";

export interface AlumnoOpcion {
  id: string;
  nombre_completo: string;
  instituto: string | null;
  curso: string | null;
  direccion_validada: boolean;
  saldo_horas: number;
}

const initialState: DocenteActionState = {
  ok: false,
  error: null,
  message: null,
};

function fechaHoyMontevideo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Montevideo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function AgendarClaseForm({
  alumnos,
  zoomAutoDisponible = false,
}: {
  alumnos: AlumnoOpcion[];
  zoomAutoDisponible?: boolean;
}) {
  const [alumnoId, setAlumnoId] = useState<string>(alumnos[0]?.id ?? "");
  const [modalidad, setModalidad] = useState<"online" | "sede" | "domicilio">(
    "online",
  );
  const [duracionMin, setDuracionMin] = useState<number>(60);
  const [state, action, isPending] = useActionState(
    agendarClaseAction,
    initialState,
  );

  const alumnoSeleccionado = alumnos.find((a) => a.id === alumnoId);
  const saldoBajo = (alumnoSeleccionado?.saldo_horas ?? 0) <= 0;
  const faltaDomicilio =
    modalidad === "domicilio" && !alumnoSeleccionado?.direccion_validada;

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <CalendarPlus className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Agendar nueva clase
          </h2>
          <p className="text-xs text-muted">
            Horario en America/Montevideo · A domicilio suma buffer automático de ±30 min.
          </p>
        </div>
      </div>

      {alumnos.length === 0 ? (
        <p className="mt-4 rounded-xl bg-surface-muted px-4 py-4 text-sm text-muted">
          Todavía no hay alumnos registrados. Cuando un alumno ingrese con Google,
          aparecerá automáticamente acá.
        </p>
      ) : (
        <form action={action} className="mt-5 space-y-4">
          {state.error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {state.error}
            </div>
          ) : null}

          {state.ok && state.message ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{state.message}</span>
            </div>
          ) : null}

          <input type="hidden" name="modalidad" value={modalidad} />
          <input type="hidden" name="duracion_min" value={duracionMin} />

          {/* Alumno */}
          <div className="space-y-1.5">
            <label
              htmlFor="agendar-alumno"
              className="block text-xs font-medium text-foreground"
            >
              Alumno
            </label>
            <select
              id="agendar-alumno"
              name="alumno_id"
              value={alumnoId}
              onChange={(e) => setAlumnoId(e.target.value)}
              required
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent"
            >
              {alumnos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre_completo} · {formatearHoras(a.saldo_horas)}
                  {a.instituto ? ` (${a.instituto})` : ""}
                </option>
              ))}
            </select>

            {saldoBajo ? (
              <p className="flex items-center gap-1.5 text-xs text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Saldo en {formatearHoras(alumnoSeleccionado?.saldo_horas ?? 0)}: se puede
                agendar igual y acreditar horas luego.
              </p>
            ) : null}
          </div>

          {/* Fecha y hora */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="agendar-fecha"
                className="block text-xs font-medium text-foreground"
              >
                Fecha
              </label>
              <input
                id="agendar-fecha"
                name="fecha"
                type="date"
                required
                defaultValue={fechaHoyMontevideo()}
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="agendar-hora"
                className="block text-xs font-medium text-foreground"
              >
                Hora de inicio
              </label>
              <input
                id="agendar-hora"
                name="hora"
                type="time"
                required
                defaultValue="17:00"
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent"
              />
            </div>
          </div>

          {/* Duración */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">
              Duración
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { min: 60, label: "1 h (60 min)" },
                { min: 90, label: "1,5 h (90 min)" },
                { min: 120, label: "2 h (120 min)" },
              ].map((op) => {
                const activo = duracionMin === op.min;
                return (
                  <button
                    key={op.min}
                    type="button"
                    onClick={() => setDuracionMin(op.min)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      activo
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    {op.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modalidad */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">
              Modalidad
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "online", label: "Online", Icon: Video },
                  { id: "sede", label: "La Blanqueada", Icon: Building2 },
                  { id: "domicilio", label: "Domicilio", Icon: Home },
                ] as const
              ).map(({ id, label, Icon }) => {
                const activo = modalidad === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setModalidad(id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      activo
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {modalidad === "online" ? (
            <div className="space-y-1.5">
              <label
                htmlFor="agendar-url"
                className="block text-xs font-medium text-foreground"
              >
                {zoomAutoDisponible
                  ? "Enlace de Zoom / Meet (opcional: vacío = crear en tu Zoom)"
                  : "Enlace de Zoom / Meet"}
              </label>
              <input
                id="agendar-url"
                name="ubicacion_o_url"
                type="url"
                required={!zoomAutoDisponible}
                placeholder={
                  zoomAutoDisponible
                    ? "Dejá vacío para generar reunión automática en tu Zoom"
                    : "https://meet.google.com/... o https://zoom.us/j/..."
                }
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent"
              />
              {zoomAutoDisponible ? (
                <p className="text-[11px] text-muted">
                  Si lo dejás vacío, se crea la reunión en tu Zoom, aparece en la app y te llega el link por email.
                </p>
              ) : null}
            </div>
          ) : null}

          {faltaDomicilio ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              Este alumno aún no tiene dirección validada. Cargala en la tarjeta de
              alumnos antes de agendar a domicilio.
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isPending || faltaDomicilio}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            )}
            Confirmar clase
          </button>
        </form>
      )}
    </section>
  );
}
