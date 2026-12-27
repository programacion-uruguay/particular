"use client";

import { useActionState, useState } from "react";
import { AlertTriangle, XCircle } from "lucide-react";
import {
  cancelarClasePortalAction,
  type PortalCancelState,
} from "@/app/portal/actions";
import { evaluarVentanaCancelacion } from "@/lib/time";

const initialState: PortalCancelState = {
  ok: false,
  error: null,
  message: null,
};

export function CancelarClaseButton({
  claseId,
  inicioIso,
  minutosCorte,
  compact = false,
}: {
  claseId: string;
  inicioIso: string;
  minutosCorte: number;
  compact?: boolean;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());
  const [state, action, isPending] = useActionState(
    async (prev: PortalCancelState, formData: FormData) => {
      const res = await cancelarClasePortalAction(prev, formData);
      if (res.ok && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("particular:agenda-cambiada"));
      }
      return res;
    },
    initialState,
  );

  const ventana = evaluarVentanaCancelacion(inicioIso, ahoraMs, minutosCorte);

  if (ventana.yaIniciada) {
    return null;
  }

  const puedeCancelar = ventana.dentroDeTermino;

  if (!puedeCancelar) {
    return (
      <div className={compact ? "inline-flex flex-wrap items-center gap-2" : "mt-3 space-y-1"}>
        <button
          type="button"
          disabled
          title={`Solo podés cancelar con más de ${minutosCorte} minutos de anticipación.`}
          className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-muted opacity-60"
        >
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Cancelar
        </button>
        {!compact ? (
          <p className="text-[11px] text-amber-700">
            Solo podés cancelar con más de 1 hora de anticipación (faltan{" "}
            {ventana.minutosRestantes} min).
          </p>
        ) : null}
      </div>
    );
  }

  if (compact && !confirmando && !state.error && !(state.ok && state.message)) {
    return (
      <button
        type="button"
        onClick={() => {
          setAhoraMs(Date.now());
          setConfirmando(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-surface px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
      >
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Cancelar
      </button>
    );
  }

  return (
    <div className={compact ? "basis-full mt-2" : "mt-3"}>
      {state.error ? (
        <p className="mb-2 text-xs text-red-700">{state.error}</p>
      ) : null}
      {state.ok && state.message ? (
        <p className="mb-2 text-xs font-medium text-emerald-700">
          {state.message}
        </p>
      ) : null}

      {!confirmando ? (
        <button
          type="button"
          onClick={() => {
            setAhoraMs(Date.now());
            setConfirmando(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-surface px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
        >
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Cancelar clase
        </button>
      ) : (
        <form
          action={action}
          className="space-y-2.5 rounded-xl border border-border bg-surface-muted/50 p-3"
        >
          <input type="hidden" name="clase_id" value={claseId} />
          <p className="flex items-start gap-1.5 text-xs text-foreground">
            <AlertTriangle
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>
              Estás a tiempo (faltan {ventana.minutosRestantes} min). Se cancelará
              sin descuento de horas.
            </span>
          </p>
          <input
            name="motivo"
            type="text"
            placeholder="Motivo (opcional)"
            className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {isPending ? "Cancelando..." : "Confirmar cancelación"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground"
            >
              Volver
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
