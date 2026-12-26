"use client";

import { useActionState, useState } from "react";
import { Home, MapPin, PlusCircle } from "lucide-react";
import {
  cargarPlanAction,
  validarDomicilioAction,
  type DocenteActionState,
} from "@/app/docente/actions";
import { formatearHoras } from "@/lib/money";
import type { AlumnoOpcion } from "@/components/docente/AgendarClaseForm";

const initialState: DocenteActionState = {
  ok: false,
  error: null,
  message: null,
};

export function AlumnosGestionPanel({
  alumnos,
}: {
  alumnos: AlumnoOpcion[];
}) {
  const [activoId, setActivoId] = useState<string | null>(null);
  const [modo, setModo] = useState<"horas" | "domicilio" | null>(null);

  const [planState, planAction, isPlanPending] = useActionState(
    cargarPlanAction,
    initialState,
  );
  const [dirState, dirAction, isDirPending] = useActionState(
    validarDomicilioAction,
    initialState,
  );

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-base font-semibold text-foreground">
        Alumnos y saldos
      </h2>
      <p className="mt-1 text-xs text-muted">
        Cargá packs/horas o validá direcciones para habilitar clases a domicilio.
      </p>

      {planState.message || dirState.message ? (
        <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {planState.message ?? dirState.message}
        </p>
      ) : null}

      {alumnos.length === 0 ? (
        <p className="mt-5 rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-muted">
          Aún no hay alumnos en esta academia.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {alumnos.map((alumno) => {
            const bajo = alumno.saldo_horas <= 1;
            const abierto = activoId === alumno.id;

            return (
              <li key={alumno.id} className="py-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {alumno.nombre_completo}
                    </p>
                    <p className="text-xs text-muted">
                      {alumno.instituto ? `${alumno.instituto}` : "Sin instituto"}
                      {alumno.curso ? ` · ${alumno.curso}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
                      bajo
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {formatearHoras(alumno.saldo_horas)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActivoId(abierto && modo === "horas" ? null : alumno.id);
                      setModo("horas");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
                  >
                    <PlusCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    Cargar horas
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivoId(abierto && modo === "domicilio" ? null : alumno.id);
                      setModo("domicilio");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface-muted"
                  >
                    {alumno.direccion_validada ? (
                      <Home className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    )}
                    {alumno.direccion_validada
                      ? "Domicilio validado"
                      : "Validar domicilio"}
                  </button>
                </div>

                {abierto && modo === "horas" ? (
                  <form
                    action={planAction}
                    className="grid gap-2 rounded-xl border border-border bg-surface-muted/40 p-3 sm:grid-cols-3"
                  >
                    <input type="hidden" name="alumno_id" value={alumno.id} />
                    <select
                      name="tipo"
                      defaultValue="pack"
                      className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
                    >
                      <option value="pack">Pack</option>
                      <option value="suelta">Clase suelta</option>
                      <option value="abono_mensual">Abono mensual</option>
                    </select>
                    <input
                      name="horas"
                      type="number"
                      step="0.5"
                      min="0.5"
                      defaultValue="4"
                      required
                      placeholder="Horas"
                      className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={isPlanPending}
                      className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {isPlanPending ? "Cargando..." : "Acreditar"}
                    </button>
                    {planState.error ? (
                      <p className="text-xs text-red-700 sm:col-span-3">
                        {planState.error}
                      </p>
                    ) : null}
                  </form>
                ) : null}

                {abierto && modo === "domicilio" ? (
                  <form
                    action={dirAction}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-surface-muted/40 p-3 sm:flex-row"
                  >
                    <input type="hidden" name="alumno_id" value={alumno.id} />
                    <input
                      name="direccion"
                      type="text"
                      required
                      placeholder="Ej. Av. Brasil 2850, Pocitos"
                      className="flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={isDirPending}
                      className="rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background"
                    >
                      {isDirPending ? "Guardando..." : "Validar"}
                    </button>
                    {dirState.error ? (
                      <p className="text-xs text-red-700">{dirState.error}</p>
                    ) : null}
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
