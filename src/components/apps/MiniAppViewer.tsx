"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Maximize2,
  Minimize2,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  MINI_APPS_CATALOGO,
  obtenerRelacionadas,
  type MiniAppDefinicion,
} from "@/lib/mini-apps";
import { actualizarEstadoRecursoPortalAction } from "@/app/portal/actions";
import type { EstadoRecurso } from "@/components/apps/MiniAppsCatalogo";

interface MiniAppViewerProps {
  app: MiniAppDefinicion;
  iframeSrc: string;
  basePath: "/mini-apps" | "/portal/apps" | "/docente/apps";
  asignacion?: {
    asignacion_id: string;
    estado: EstadoRecurso;
  } | null;
}

export function MiniAppViewer({
  app,
  iframeSrc,
  basePath,
  asignacion = null,
}: MiniAppViewerProps) {
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [estadoActual, setEstadoActual] = useState<EstadoRecurso | null>(
    asignacion?.estado ?? null,
  );
  const [errorEstado, setErrorEstado] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreen]);

  const relacionadas = obtenerRelacionadas(app);

  const handleMarcarEstado = (nuevoEstado: EstadoRecurso) => {
    if (!asignacion) return;
    setErrorEstado(null);
    const anterior = estadoActual;
    setEstadoActual(nuevoEstado);

    startTransition(async () => {
      const res = await actualizarEstadoRecursoPortalAction(
        asignacion.asignacion_id,
        nuevoEstado,
      );
      if (!res.ok) {
        setEstadoActual(anterior);
        setErrorEstado(res.error ?? "No se pudo actualizar el progreso.");
      }
    });
  };

  return (
    <div className={fullscreen ? "fixed inset-0 z-50 flex flex-col bg-background" : "space-y-4"}>
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border border-border bg-surface px-4 py-3 ${
          fullscreen ? "border-x-0 border-t-0" : "rounded-2xl"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={basePath}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Catálogo
          </Link>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
              {app.titulo}
            </h1>
            <p className="hidden items-center gap-1.5 text-[11px] text-muted sm:flex">
              <ShieldCheck className="h-3 w-3 text-emerald-700" aria-hidden="true" />
              {app.categoria} · {app.etiqueta} · Entorno aislado
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="cambiar-mini-app">
            Cambiar de mini-app
          </label>
          <select
            id="cambiar-mini-app"
            value={app.slug}
            onChange={(e) => router.push(`${basePath}/${e.target.value}`)}
            className="max-w-[200px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
          >
            {MINI_APPS_CATALOGO.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.titulo}
              </option>
            ))}
          </select>

          {asignacion && estadoActual ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isPending || estadoActual === "en_curso"}
                onClick={() => handleMarcarEstado("en_curso")}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  estadoActual === "en_curso"
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
                } disabled:cursor-not-allowed`}
              >
                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                En curso
              </button>
              <button
                type="button"
                disabled={isPending || estadoActual === "completado"}
                onClick={() => handleMarcarEstado("completado")}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  estadoActual === "completado"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
                } disabled:cursor-not-allowed`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Completada
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
            title="Reiniciar mini-app"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reiniciar</span>
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-semibold text-background transition hover:opacity-90"
            title={fullscreen ? "Salir de pantalla completa (Esc)" : "Pantalla completa"}
          >
            {fullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salir</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Pantalla completa</span>
              </>
            )}
          </button>
        </div>
      </div>

      {errorEstado ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {errorEstado}
        </p>
      ) : null}

      <div
        className={`overflow-hidden bg-[#f7f6f2] ${
          fullscreen
            ? "flex-1"
            : "h-[calc(100vh-220px)] min-h-[600px] rounded-2xl border border-border"
        }`}
      >
        <iframe
          key={reloadKey}
          src={iframeSrc}
          title={app.titulo}
          sandbox="allow-scripts allow-modals"
          referrerPolicy="no-referrer"
          className="h-full w-full border-0 bg-[#f7f6f2]"
        />
      </div>

      {!fullscreen && relacionadas.length > 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Mini-apps relacionadas
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {relacionadas.map((rel) => (
              <Link
                key={rel.slug}
                href={`${basePath}/${rel.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
              >
                {rel.titulo}
                <ArrowRight className="h-3 w-3 text-muted" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
