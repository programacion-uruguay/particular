"use client";

import { useActionState, useState } from "react";
import { CalendarClock, CheckCircle2, Loader2, Save, Video } from "lucide-react";
import {
  guardarDisponibilidadAction,
  type DocenteActionState,
} from "@/app/docente/actions";
import type { ModalidadClase } from "@/lib/almanaque";

export interface BloqueEditable {
  dia_semana: number; // 1 = lunes ... 7 = domingo
  hora_inicio: string; // "HH:MM"
  hora_fin: string; // "HH:MM"
  modalidades: ModalidadClase[];
}

interface DiaFila {
  dia_semana: number;
  label: string;
  activo: boolean;
  hora_inicio: string;
  hora_fin: string;
  modalidades: ModalidadClase[];
}

const DIAS: { dia: number; label: string }[] = [
  { dia: 1, label: "Lunes" },
  { dia: 2, label: "Martes" },
  { dia: 3, label: "Miércoles" },
  { dia: 4, label: "Jueves" },
  { dia: 5, label: "Viernes" },
  { dia: 6, label: "Sábado" },
  { dia: 7, label: "Domingo" },
];

const MODALIDADES_OPS: { id: ModalidadClase; label: string }[] = [
  { id: "online", label: "Online" },
  { id: "sede", label: "Sede" },
  { id: "domicilio", label: "Domicilio" },
];

const initialState: DocenteActionState = {
  ok: false,
  error: null,
  message: null,
};

function normalizarHora(hhmm: string): string {
  return hhmm.slice(0, 5);
}

export function DisponibilidadDocentePanel({
  bloquesIniciales,
  urlOnlineDefaultInicial,
  esAdmin,
}: {
  bloquesIniciales: BloqueEditable[];
  urlOnlineDefaultInicial: string;
  esAdmin: boolean;
}) {
  const [filas, setFilas] = useState<DiaFila[]>(() =>
    DIAS.map(({ dia, label }) => {
      const existente = bloquesIniciales.find((b) => b.dia_semana === dia);
      return {
        dia_semana: dia,
        label,
        activo: Boolean(existente),
        hora_inicio: existente ? normalizarHora(existente.hora_inicio) : dia === 6 ? "09:00" : "15:00",
        hora_fin: existente ? normalizarHora(existente.hora_fin) : dia === 6 ? "13:00" : "21:00",
        modalidades:
          existente && existente.modalidades.length > 0
            ? existente.modalidades
            : ["online", "sede", "domicilio"],
      };
    }),
  );

  const [urlOnline, setUrlOnline] = useState(urlOnlineDefaultInicial);
  const [state, action, isPending] = useActionState(
    guardarDisponibilidadAction,
    initialState,
  );

  function actualizarFila(dia: number, patch: Partial<DiaFila>) {
    setFilas((prev) =>
      prev.map((f) => (f.dia_semana === dia ? { ...f, ...patch } : f)),
    );
  }

  function toggleModalidad(dia: number, mod: ModalidadClase) {
    setFilas((prev) =>
      prev.map((f) => {
        if (f.dia_semana !== dia) return f;
        const existe = f.modalidades.includes(mod);
        if (existe && f.modalidades.length === 1) return f; // Mantener al menos 1 modalidad
        return {
          ...f,
          modalidades: existe
            ? f.modalidades.filter((m) => m !== mod)
            : [...f.modalidades, mod],
        };
      }),
    );
  }

  const bloquesJson = JSON.stringify(
    filas
      .filter((f) => f.activo)
      .map((f) => ({
        dia_semana: f.dia_semana,
        hora_inicio: f.hora_inicio,
        hora_fin: f.hora_fin,
        modalidades: f.modalidades,
      })),
  );

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold">Disponibilidad semanal</h2>
          <p className="text-xs text-muted">
            Definí qué días y franjas se muestran en el almanaque público y en el portal de alumnos.
          </p>
        </div>
      </div>

      <form action={action} className="mt-4 space-y-4">
        <input type="hidden" name="bloques_json" value={bloquesJson} />

        {state.error ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {state.error}
          </p>
        ) : null}

        {state.ok && state.message ? (
          <p
            role="status"
            className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {state.message}
          </p>
        ) : null}

        <ul className="divide-y divide-border rounded-xl border border-border">
          {filas.map((fila) => (
            <li key={fila.dia_semana} className="p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={fila.activo}
                    onChange={(e) =>
                      actualizarFila(fila.dia_semana, { activo: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  {fila.label}
                </label>

                {fila.activo ? (
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <input
                      type="time"
                      aria-label={`Inicio ${fila.label}`}
                      value={fila.hora_inicio}
                      onChange={(e) =>
                        actualizarFila(fila.dia_semana, {
                          hora_inicio: e.target.value,
                        })
                      }
                      className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none focus:border-accent"
                    />
                    <span className="text-muted">–</span>
                    <input
                      type="time"
                      aria-label={`Fin ${fila.label}`}
                      value={fila.hora_fin}
                      onChange={(e) =>
                        actualizarFila(fila.dia_semana, {
                          hora_fin: e.target.value,
                        })
                      }
                      className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none focus:border-accent"
                    />
                  </div>
                ) : (
                  <span className="text-[11px] text-muted">No disponible</span>
                )}
              </div>

              {fila.activo ? (
                <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                  {MODALIDADES_OPS.map((op) => {
                    const checked = fila.modalidades.includes(op.id);
                    return (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => toggleModalidad(fila.dia_semana, op.id)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                          checked
                            ? "border-accent/40 bg-accent/10 text-accent"
                            : "border-border bg-surface text-muted hover:text-foreground"
                        }`}
                      >
                        {op.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </li>
          ))}
        </ul>

        {esAdmin ? (
          <div className="space-y-1.5 rounded-xl bg-surface-muted/60 p-3">
            <label
              htmlFor="disp-url-online"
              className="flex items-center gap-1.5 text-xs font-medium text-foreground"
            >
              <Video className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Enlace Zoom / Meet por defecto (opcional)
            </label>
            <input
              id="disp-url-online"
              name="url_online_default"
              type="url"
              value={urlOnline}
              onChange={(e) => setUrlOnline(e.target.value)}
              placeholder="https://meet.google.com/... o https://zoom.us/j/..."
              className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
            />
            <p className="text-[11px] text-muted">
              Si lo completás, las reservas online hechas por alumnos heredarán este enlace automáticamente.
            </p>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-background transition hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isPending ? "Guardando horarios..." : "Guardar disponibilidad"}
        </button>
      </form>
    </section>
  );
}
