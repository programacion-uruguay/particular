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
}: {
  claseId: string;
  inicioIso: string;
  minutosCorte: number;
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

  return (
    <div className="mt-3">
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
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:bg-surface-muted hover:text-foreground"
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
              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                ventana.dentroDeTermino ? "text-emerald-700" : "text-amber-600"
              }`}
              aria-hidden="true"
            />
            <span>
              {ventana.dentroDeTermino
                ? `Estás a tiempo (faltan ${ventana.minutosRestantes} min). No se descontarán horas.`
                : `Faltan menos de ${minutosCorte} min (${ventana.minutosRestantes} min). Se descontará la clase del saldo salvo que el docente la revierta.`}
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
