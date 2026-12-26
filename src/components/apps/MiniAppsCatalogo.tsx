"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Binary,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  GitBranch,
  Hash,
  Layers,
  ListOrdered,
  PlayCircle,
  Search,
  Sparkles,
  Table2,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import {
  CATEGORIAS_MINI_APPS,
  slugDesdeRutaMiniApp,
  type CategoriaMiniApp,
  type MiniAppItem,
} from "@/lib/mini-apps";
import { actualizarEstadoRecursoPortalAction } from "@/app/portal/actions";

export type EstadoRecurso = "pendiente" | "en_curso" | "completado";

export interface AsignacionPortalUI {
  asignacion_id: string;
  alumno_id: string;
  alumno_nombre: string;
  recurso_id: string;
  titulo: string;
  descripcion: string | null;
  url_o_ruta: string;
  categoria: string | null;
  estado: EstadoRecurso;
  asignado_en: string;
  ultima_interaccion_en: string | null;
}

const ICONOS_POR_SLUG: Record<string, LucideIcon> = {
  algoritmos: GitBranch,
  "ordenamiento-cartas": Layers,
  "busqueda-binaria-cartas": Search,
  pseint: Code2,
  "tabla-tad": Table2,
  "tad-pila": Layers,
  "tad-cola": ListOrdered,
  "tad-lista-ordenada": ListOrdered,
  "tad-hashtable": Hash,
  "sandbox-js": Terminal,
  "conversor-numerico": Binary,
};

const ESTILOS_CATEGORIA: Record<CategoriaMiniApp, string> = {
  Algoritmos: "bg-blue-50 text-blue-700 border-blue-200",
  Estructuras: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Programación: "bg-amber-50 text-amber-800 border-amber-200",
  Herramientas: "bg-slate-100 text-slate-700 border-slate-200",
};

const ESTADO_META: Record<
  EstadoRecurso,
  { label: string; badge: string; icon: LucideIcon }
> = {
  pendiente: {
    label: "Pendiente",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    icon: Clock,
  },
  en_curso: {
    label: "En curso",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    icon: PlayCircle,
  },
  completado: {
    label: "Completada",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
};

interface MiniAppsCatalogoProps {
  apps: MiniAppItem[];
  basePath: "/mini-apps" | "/portal/apps" | "/docente/apps";
  asignaciones?: AsignacionPortalUI[];
  mostrarNombreAlumno?: boolean;
}

export function MiniAppsCatalogo({
  apps,
  basePath,
  asignaciones = [],
  mostrarNombreAlumno = false,
}: MiniAppsCatalogoProps) {
  const [categoriaActiva, setCategoriaActiva] = useState<"Todas" | CategoriaMiniApp>("Todas");
  const [busqueda, setBusqueda] = useState("");
  const [itemsAsignados, setItemsAsignados] = useState<AsignacionPortalUI[]>(asignaciones);
  const [errorEstado, setErrorEstado] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const appsFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return apps.filter((app) => {
      if (categoriaActiva !== "Todas" && app.categoria !== categoriaActiva) {
        return false;
      }
      if (!q) return true;
      return (
        app.titulo.toLowerCase().includes(q) ||
        app.descripcion.toLowerCase().includes(q) ||
        app.categoria.toLowerCase().includes(q) ||
        app.etiqueta.toLowerCase().includes(q)
      );
    });
  }, [apps, categoriaActiva, busqueda]);

  const handleCambiarEstado = (asignacionId: string, nuevoEstado: EstadoRecurso) => {
    setErrorEstado(null);
    setPendingId(asignacionId);
    const anterior = itemsAsignados;
    setItemsAsignados((prev) =>
      prev.map((a) => (a.asignacion_id === asignacionId ? { ...a, estado: nuevoEstado } : a)),
    );

    startTransition(async () => {
      const res = await actualizarEstadoRecursoPortalAction(asignacionId, nuevoEstado);
      setPendingId(null);
      if (!res.ok) {
        setItemsAsignados(anterior);
        setErrorEstado(res.error ?? "No se pudo actualizar el estado.");
      }
    });
  };

  const slugsRecomendados = useMemo(() => {
    return new Set(
      itemsAsignados
        .filter((a) => a.estado !== "completado")
        .map((a) => slugDesdeRutaMiniApp(a.url_o_ruta))
        .filter((s): s is string => s !== null),
    );
  }, [itemsAsignados]);

  return (
    <div className="space-y-8">
      {itemsAsignados.length > 0 ? (
        <section
          aria-labelledby="recomendadas-heading"
          className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="recomendadas-heading"
                  className="text-base font-semibold text-foreground sm:text-lg"
                >
                  Recomendadas por tu docente
                </h2>
                <p className="text-xs text-muted">
                  Marcá tu progreso cuando practiques cada mini-app.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-surface-muted px-2.5 py-1 font-mono text-xs font-medium text-muted">
              {itemsAsignados.filter((a) => a.estado === "completado").length}/
              {itemsAsignados.length} completadas
            </span>
          </div>

          {errorEstado ? (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {errorEstado}
            </p>
          ) : null}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {itemsAsignados.map((asig) => {
              const slug = slugDesdeRutaMiniApp(asig.url_o_ruta);
              const meta = ESTADO_META[asig.estado];
              const EstadoIcon = meta.icon;
              const cargando = isPending && pendingId === asig.asignacion_id;

              return (
                <article
                  key={asig.asignacion_id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}
                      >
                        <EstadoIcon className="h-3 w-3" aria-hidden="true" />
                        {meta.label}
                      </span>
                      {mostrarNombreAlumno ? (
                        <span className="text-[11px] font-medium text-muted">
                          {asig.alumno_nombre}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-semibold text-foreground">{asig.titulo}</h3>
                    {asig.descripcion ? (
                      <p className="text-xs leading-relaxed text-muted">{asig.descripcion}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {slug ? (
                      <Link
                        href={`${basePath}/${slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover"
                      >
                        Abrir mini-app
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}

                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        disabled={cargando || asig.estado === "en_curso"}
                        onClick={() => handleCambiarEstado(asig.asignacion_id, "en_curso")}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          asig.estado === "en_curso"
                            ? "border-blue-200 bg-blue-50 text-blue-700"
                            : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
                        } disabled:cursor-not-allowed disabled:opacity-70`}
                      >
                        En curso
                      </button>
                      <button
                        type="button"
                        disabled={cargando || asig.estado === "completado"}
                        onClick={() => handleCambiarEstado(asig.asignacion_id, "completado")}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          asig.estado === "completado"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
                        } disabled:cursor-not-allowed disabled:opacity-70`}
                      >
                        Completada
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Filtrar mini-apps por categoría"
          >
            {(["Todas", ...CATEGORIAS_MINI_APPS] as const).map((cat) => {
              const activa = categoriaActiva === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activa}
                  onClick={() => setCategoriaActiva(cat)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                    activa
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <label className="relative block w-full sm:w-64">
            <span className="sr-only">Buscar mini-app</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar visualizador..."
              className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </label>
        </div>

        {appsFiltradas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No encontramos mini-apps con ese filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoriaActiva("Todas");
                setBusqueda("");
              }}
              className="mt-3 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
            >
              Ver las {apps.length} mini-apps
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {appsFiltradas.map((app) => {
              const Icon = ICONOS_POR_SLUG[app.slug] ?? Cpu;
              const esRecomendada = slugsRecomendados.has(app.slug);

              return (
                <article
                  key={app.slug}
                  className="group flex flex-col rounded-2xl border border-border bg-surface p-5 transition hover:border-foreground/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${ESTILOS_CATEGORIA[app.categoria]}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {esRecomendada ? (
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          Asignada
                        </span>
                      ) : null}
                      <span className="rounded-full bg-surface-muted px-2.5 py-0.5 font-mono text-[10px] font-medium text-muted">
                        {app.etiqueta}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-4 text-base font-semibold text-foreground">{app.titulo}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
                    {app.descripcion}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
                    <span className="text-xs font-medium text-muted">{app.categoria}</span>
                    <Link
                      href={`${basePath}/${app.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background transition hover:opacity-90"
                    >
                      Abrir
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
