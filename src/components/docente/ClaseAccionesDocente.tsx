"use client";

import { useActionState, useState } from "react";
import { CheckSquare, Loader2, RotateCcw, Video, XCircle } from "lucide-react";
import {
  actualizarEnlaceClaseAction,
  cancelarClaseDocenteAction,
  registrarPostClaseAction,
  revertirCancelacionAction,
  type DocenteActionState,
} from "@/app/docente/actions";
import { GenerarZoomPendienteButton } from "@/components/agenda/GenerarZoomPendienteButton";

const initialState: DocenteActionState = {
  ok: false,
  error: null,
  message: null,
};

export function ClaseAccionesDocente({
  claseId,
  estado,
  yaRevertida,
  modalidad,
  ubicacionUrl,
}: {
  claseId: string;
  estado: string;
  yaRevertida: boolean;
  modalidad?: "online" | "sede" | "domicilio";
  ubicacionUrl?: string | null;
}) {
  const [mostrarPost, setMostrarPost] = useState(false);
  const [mostrarEnlace, setMostrarEnlace] = useState(false);
  const [mostrarRb09, setMostrarRb09] = useState(false);

  const [postState, postAction, isPostPending] = useActionState(
    registrarPostClaseAction,
    initialState,
  );
  const [enlaceState, enlaceAction, isEnlacePending] = useActionState(
    actualizarEnlaceClaseAction,
    initialState,
  );
  const [rb09State, rb09Action, isRb09Pending] = useActionState(
    revertirCancelacionAction,
    initialState,
  );

  if (estado === "agendada") {
    return (
      <div className="mt-2.5 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMostrarPost((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition hover:bg-surface-muted"
          >
            <CheckSquare className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            {mostrarPost ? "Cerrar registro" : "Post-clase"}
          </button>

          {modalidad === "online" ? (
            <>
              {!ubicacionUrl ? (
                <GenerarZoomPendienteButton claseId={claseId} modo="docente" />
              ) : null}
              <button
                type="button"
                onClick={() => setMostrarEnlace((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground transition hover:bg-surface-muted"
              >
                <Video className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                {ubicacionUrl ? "Editar enlace" : "Cargar enlace"}
              </button>
            </>
          ) : null}

          <form action={cancelarClaseDocenteAction}>
            <input type="hidden" name="clase_id" value={claseId} />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-muted transition hover:bg-surface-muted hover:text-foreground"
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Cancelar (sin débito)
            </button>
          </form>
        </div>

        {mostrarEnlace && modalidad === "online" ? (
          <form
            action={enlaceAction}
            className="flex flex-col gap-2 rounded-xl border border-border bg-surface-muted/40 p-3 sm:flex-row sm:items-center"
          >
            <input type="hidden" name="clase_id" value={claseId} />
            <input
              name="url"
              type="url"
              required
              defaultValue={ubicacionUrl ?? ""}
              placeholder="https://meet.google.com/... o https://zoom.us/j/..."
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={isEnlacePending}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {isEnlacePending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Guardar enlace
            </button>
            {enlaceState.error ? (
              <p className="text-xs text-red-700">{enlaceState.error}</p>
            ) : null}
            {enlaceState.ok && enlaceState.message ? (
              <p className="text-xs font-medium text-emerald-700">
                {enlaceState.message}
              </p>
            ) : null}
          </form>
        ) : null}

        {mostrarPost ? (
          <form
            action={postAction}
            className="space-y-2.5 rounded-xl border border-border bg-surface-muted/40 p-3.5"
          >
            <input type="hidden" name="clase_id" value={claseId} />

            {postState.error ? (
              <p className="text-xs text-red-700">{postState.error}</p>
            ) : null}

            <div className="flex gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 font-medium">
                <input
                  type="radio"
                  name="estado"
                  value="realizada"
                  defaultChecked
                />
                Realizada (descuenta)
              </label>
              <label className="inline-flex items-center gap-1.5 font-medium">
                <input type="radio" name="estado" value="ausente" />
                Ausente sin aviso (descuenta)
              </label>
            </div>

            <input
              name="tema_visto"
              type="text"
              required
              placeholder="Tema visto en clase"
              className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
            />
            <input
              name="tarea_asignada"
              type="text"
              placeholder="Tarea asignada (opcional)"
              className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
            />
            <textarea
              name="observacion_visible"
              rows={2}
              placeholder="Observación visible para alumno y tutor"
              className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
            />
            <textarea
              name="nota_interna"
              rows={2}
              placeholder="Nota interna privada (solo docente/admin)"
              className="w-full rounded-lg border border-amber-200 bg-amber-50/40 px-3 py-1.5 text-xs outline-none focus:border-amber-400"
            />

            <button
              type="submit"
              disabled={isPostPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background disabled:opacity-50"
            >
              {isPostPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Guardar registro y descontar
            </button>
          </form>
        ) : null}
      </div>
    );
  }

  if (estado === "cancelada_fuera_termino" && !yaRevertida) {
    return (
      <div className="mt-2.5 space-y-2">
        <button
          type="button"
          onClick={() => setMostrarRb09((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Revertir descuento (RB-09)
        </button>

        {mostrarRb09 ? (
          <form
            action={rb09Action}
            className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 sm:flex-row"
          >
            <input type="hidden" name="clase_id" value={claseId} />
            <input
              name="motivo"
              type="text"
              required
              minLength={5}
              placeholder="Motivo obligatorio (ej. Avisó por WhatsApp)"
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs outline-none"
            />
            <button
              type="submit"
              disabled={isRb09Pending}
              className="rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {isRb09Pending ? "Revirtiendo..." : "Confirmar reverso"}
            </button>
            {rb09State.error ? (
              <p className="text-xs text-red-700">{rb09State.error}</p>
            ) : null}
          </form>
        ) : null}
      </div>
    );
  }

  return null;
}
