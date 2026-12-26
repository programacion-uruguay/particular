"use client";

import { useActionState, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
  Video,
} from "lucide-react";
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

interface FranjaEditable {
  key: string;
  hora_inicio: string;
  hora_fin: string;
  modalidades: ModalidadClase[];
}

interface DiaGrupo {
  dia_semana: number;
  label: string;
  activo: boolean;
  franjas: FranjaEditable[];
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
  { id: "online", label: "Zoom / Online" },
  { id: "sede", label: "En casa / Sede" },
  { id: "domicilio", label: "Domicilio" },
];

const MAX_FRANJAS_DIA = 4;

const initialState: DocenteActionState = {
  ok: false,
  error: null,
  message: null,
};

function normalizarHora(hhmm: string): string {
  return hhmm.slice(0, 5);
}

function defaultFranja(dia: number, sufijo: string): FranjaEditable {
  return {
    key: `${dia}-${sufijo}`,
    hora_inicio: dia === 6 ? "07:00" : "15:00",
    hora_fin: dia === 6 ? "23:00" : "21:00",
    modalidades:
      dia === 6 ? ["online", "domicilio"] : ["online", "sede", "domicilio"],
  };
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
  const [seq, setSeq] = useState(100);
  const [dias, setDias] = useState<DiaGrupo[]>(() =>
    DIAS.map(({ dia, label }) => {
      const existentes = bloquesIniciales.filter((b) => b.dia_semana === dia);
      return {
        dia_semana: dia,
        label,
        activo: existentes.length > 0,
        franjas:
          existentes.length > 0
            ? existentes.map((b, i) => ({
                key: `${dia}-init-${i}`,
                hora_inicio: normalizarHora(b.hora_inicio),
                hora_fin: normalizarHora(b.hora_fin),
                modalidades:
                  b.modalidades.length > 0
                    ? b.modalidades
                    : ["online", "sede", "domicilio"],
              }))
            : [defaultFranja(dia, "def")],
      };
    }),
  );

  const [urlOnline, setUrlOnline] = useState(urlOnlineDefaultInicial);
  const [state, action, isPending] = useActionState(
    guardarDisponibilidadAction,
    initialState,
  );

  function toggleDiaActivo(dia: number, activo: boolean) {
    setDias((prev) =>
      prev.map((d) => (d.dia_semana === dia ? { ...d, activo } : d)),
    );
  }

  function agregarFranja(dia: number) {
    const nextSeq = seq + 1;
    setSeq(nextSeq);
    setDias((prev) =>
      prev.map((d) => {
        if (d.dia_semana !== dia || d.franjas.length >= MAX_FRANJAS_DIA) return d;
        return {
          ...d,
          activo: true,
          franjas: [
            ...d.franjas,
            {
              key: `${dia}-add-${nextSeq}`,
              hora_inicio: dia === 6 ? "08:00" : "09:00",
              hora_fin: "12:00",
              modalidades: ["sede"],
            },
          ],
        };
      }),
    );
  }

  function eliminarFranja(dia: number, key: string) {
    setDias((prev) =>
      prev.map((d) => {
        if (d.dia_semana !== dia || d.franjas.length <= 1) return d;
        return {
          ...d,
          franjas: d.franjas.filter((f) => f.key !== key),
        };
      }),
    );
  }

  function actualizarFranja(
    dia: number,
    key: string,
    patch: Partial<FranjaEditable>,
  ) {
    setDias((prev) =>
      prev.map((d) => {
        if (d.dia_semana !== dia) return d;
        return {
          ...d,
          franjas: d.franjas.map((f) =>
            f.key === key ? { ...f, ...patch } : f,
          ),
        };
      }),
    );
  }

  function toggleModalidad(dia: number, key: string, mod: ModalidadClase) {
    setDias((prev) =>
      prev.map((d) => {
        if (d.dia_semana !== dia) return d;
        return {
          ...d,
          franjas: d.franjas.map((f) => {
            if (f.key !== key) return f;
            const existe = f.modalidades.includes(mod);
            if (existe && f.modalidades.length === 1) return f;
            return {
              ...f,
              modalidades: existe
                ? f.modalidades.filter((m) => m !== mod)
                : [...f.modalidades, mod],
            };
          }),
        };
      }),
    );
  }

  const bloquesJson = JSON.stringify(
    dias
      .filter((d) => d.activo)
      .flatMap((d) =>
        d.franjas.map((f) => ({
          dia_semana: d.dia_semana,
          hora_inicio: f.hora_inicio,
          hora_fin: f.hora_fin,
          modalidades: f.modalidades,
        })),
      ),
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
            Podés cargar varias franjas por día (por ej. sábado 07–23 Zoom/Domicilio y 08–12 En casa).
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
          {dias.map((dia) => (
            <li key={dia.dia_semana} className="p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={dia.activo}
                    onChange={(e) =>
                      toggleDiaActivo(dia.dia_semana, e.target.checked)
                    }
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  {dia.label}
                </label>

                {dia.activo ? (
                  <button
                    type="button"
                    disabled={dia.franjas.length >= MAX_FRANJAS_DIA}
                    onClick={() => agregarFranja(dia.dia_semana)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium text-muted transition hover:bg-surface-muted hover:text-foreground disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Agregar franja
                  </button>
                ) : (
                  <span className="text-[11px] text-muted">No disponible</span>
                )}
              </div>

              {dia.activo ? (
                <div className="mt-2.5 space-y-2.5 pl-6">
                  {dia.franjas.map((franja, idx) => (
                    <div
                      key={franja.key}
                      className="space-y-2 rounded-xl border border-border/70 bg-surface-muted/35 p-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-mono text-xs">
                          <input
                            type="time"
                            aria-label={`Inicio ${dia.label} franja ${idx + 1}`}
                            value={franja.hora_inicio}
                            onChange={(e) =>
                              actualizarFranja(dia.dia_semana, franja.key, {
                                hora_inicio: e.target.value,
                              })
                            }
                            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none focus:border-accent"
                          />
                          <span className="text-muted">–</span>
                          <input
                            type="time"
                            aria-label={`Fin ${dia.label} franja ${idx + 1}`}
                            value={franja.hora_fin}
                            onChange={(e) =>
                              actualizarFranja(dia.dia_semana, franja.key, {
                                hora_fin: e.target.value,
                              })
                            }
                            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none focus:border-accent"
                          />
                        </div>

                        {dia.franjas.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => eliminarFranja(dia.dia_semana, franja.key)}
                            aria-label={`Eliminar franja ${idx + 1} de ${dia.label}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-red-700 transition hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Quitar
                          </button>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {MODALIDADES_OPS.map((op) => {
                          const checked = franja.modalidades.includes(op.id);
                          return (
                            <button
                              key={op.id}
                              type="button"
                              onClick={() =>
                                toggleModalidad(dia.dia_semana, franja.key, op.id)
                              }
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
                    </div>
                  ))}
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
