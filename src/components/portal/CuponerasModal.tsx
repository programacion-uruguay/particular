"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Building2,
  ExternalLink,
  Home,
  QrCode,
  Ticket,
  Video,
  X,
} from "lucide-react";
import { CopiarEnlaceButton } from "@/components/agenda/CopiarEnlaceButton";

export type TipoCuponera = "zoom" | "casa" | "domicilio";

export interface CuponeraItem {
  id: TipoCuponera;
  titulo: string;
  subtitulo: string;
  url: string | null;
  icono: typeof Video;
  badgeClase: string;
}

export const CUPONERAS_ITEMS: CuponeraItem[] = [
  {
    id: "zoom",
    titulo: "Cuponera Zoom",
    subtitulo: "Clases online · tarifa base $ 500/h",
    url: "https://mpago.la/1h2Wxqq",
    icono: Video,
    badgeClase: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    id: "casa",
    titulo: "Cuponera En casa",
    subtitulo: "La Blanqueada · tarifa base $ 600/h",
    url: process.env.NEXT_PUBLIC_MP_CUPONERA_CASA?.trim() || null,
    icono: Building2,
    badgeClase: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "domicilio",
    titulo: "Cuponera A domicilio",
    subtitulo: "En tu domicilio · tarifa base $ 750/h",
    url: "https://mpago.la/1c8tfCK",
    icono: Home,
    badgeClase: "bg-amber-50 text-amber-800 border-amber-200",
  },
];

function QrCanvas({ url }: { url: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    void QRCode.toCanvas(canvas, url, {
      width: 200,
      margin: 2,
      color: {
        dark: "#111827",
        light: "#ffffff",
      },
    });
  }, [url]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`Código QR de pago para ${url}`}
      className="mx-auto rounded-xl border border-border bg-white p-2 shadow-xs"
    />
  );
}

export function CuponerasModal({
  variant = "button",
}: {
  variant?: "button" | "card";
}) {
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState<TipoCuponera>("zoom");

  useEffect(() => {
    if (!abierto) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setAbierto(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [abierto]);

  const seleccionada =
    CUPONERAS_ITEMS.find((c) => c.id === activa) ?? CUPONERAS_ITEMS[0];
  const IconoActiva = seleccionada.icono;

  return (
    <>
      {variant === "card" ? (
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Ticket className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Cuponeras (Mercado Pago)
                </h2>
                <p className="text-[11px] text-muted">
                  Abrí el QR o el link de pago según tu modalidad
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CUPONERAS_ITEMS.map((item) => {
                const Icon = item.icono;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiva(item.id);
                      setAbierto(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
                  >
                    <Icon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {item.titulo.replace("Cuponera ", "")}
                    <QrCode className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => {
            setActiva("zoom");
            setAbierto(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground whitespace-nowrap transition hover:bg-surface-muted"
        >
          <QrCode className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Cuponeras
        </button>
      )}

      {abierto ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cuponeras-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAbierto(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="cuponeras-modal-title"
                  className="text-base font-bold text-foreground"
                >
                  Cuponeras de horas
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Escaneá el QR con Mercado Pago o abrí el enlace directo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar modal"
                className="rounded-lg p-1.5 text-muted transition hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {CUPONERAS_ITEMS.map((item) => {
                const Icon = item.icono;
                const isSelected = item.id === activa;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiva(item.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-center text-xs font-medium transition ${
                      isSelected
                        ? "border-accent bg-accent/10 text-foreground ring-1 ring-accent"
                        : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${isSelected ? "text-accent" : ""}`}
                      aria-hidden="true"
                    />
                    <span className="leading-tight">
                      {item.titulo.replace("Cuponera ", "")}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-2xl border border-border bg-surface-muted/40 p-4 text-center">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${seleccionada.badgeClase}`}
              >
                <IconoActiva className="h-3 w-3" aria-hidden="true" />
                {seleccionada.titulo}
              </span>
              <p className="mt-1.5 text-xs text-muted">
                {seleccionada.subtitulo}
              </p>

              {seleccionada.url ? (
                <div className="mt-4 space-y-3">
                  <QrCanvas url={seleccionada.url} />
                  <p className="font-mono text-[11px] text-muted break-all">
                    {seleccionada.url}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <a
                      href={seleccionada.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover"
                    >
                      Pagar en Mercado Pago
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <CopiarEnlaceButton url={seleccionada.url} />
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-5 text-xs text-amber-900">
                  El enlace de Mercado Pago para <strong>Cuponera En casa</strong>{" "}
                  todavía no está cargado.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
