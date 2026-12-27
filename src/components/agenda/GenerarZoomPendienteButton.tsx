"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Loader2, Sparkles, Video } from "lucide-react";
import { generarZoomClasePendientePortalAction } from "@/app/portal/actions";
import { generarZoomClaseDocenteAction } from "@/app/docente/actions";
import { CopiarEnlaceButton } from "@/components/agenda/CopiarEnlaceButton";

interface GenerarZoomPendienteButtonProps {
  claseId: string;
  modo: "portal" | "docente";
}

export function GenerarZoomPendienteButton({
  claseId,
  modo,
}: GenerarZoomPendienteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    joinUrl: string;
    meetingId?: string | null;
    passcode?: string | null;
    message?: string | null;
  } | null>(null);

  const handleClick = () => {
    setError(null);
    startTransition(async () => {
      const res =
        modo === "portal"
          ? await generarZoomClasePendientePortalAction(claseId)
          : await generarZoomClaseDocenteAction(claseId);

      if (!res.ok || !res.joinUrl) {
        setError(
          res.error ??
            "No pudimos crear la reunión de Zoom automáticamente. Reintentá en unos segundos.",
        );
        return;
      }

      setResultado({
        joinUrl: res.joinUrl,
        meetingId:
          "meetingId" in res && typeof res.meetingId === "string"
            ? res.meetingId
            : null,
        passcode:
          "passcode" in res && typeof res.passcode === "string"
            ? res.passcode
            : null,
        message: res.message,
      });
      router.refresh();
    });
  };

  if (resultado) {
    return (
      <div className="mt-2 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs">
        <p className="flex items-center gap-1.5 font-medium text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {resultado.message ?? "Reunión creada en Zoom y confirmación enviada por email."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={resultado.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover"
          >
            Abrir en Zoom
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <CopiarEnlaceButton url={resultado.joinUrl} />
        </div>
        {resultado.meetingId || resultado.passcode ? (
          <p className="font-mono text-[11px] text-emerald-900/80">
            {resultado.meetingId ? `ID: ${resultado.meetingId}` : ""}
            {resultado.meetingId && resultado.passcode ? " · " : ""}
            {resultado.passcode ? `Código: ${resultado.passcode}` : ""}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={modo === "docente" ? "inline-flex flex-col items-start gap-1" : "mt-2 space-y-1.5"}>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className={`inline-flex items-center gap-1.5 rounded-lg font-semibold transition disabled:opacity-60 ${
          modo === "portal"
            ? "bg-accent px-3 py-1.5 text-xs text-white hover:bg-accent-hover"
            : "border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs text-blue-700 hover:bg-blue-100"
        }`}
      >
        {isPending ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Creando reunión en Zoom...
          </>
        ) : modo === "portal" ? (
          <>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Generar enlace de Zoom y enviar email
          </>
        ) : (
          <>
            <Video className="h-3.5 w-3.5" aria-hidden="true" />
            Generar Zoom automático
          </>
        )}
      </button>

      {error ? (
        <p className="max-w-md rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
