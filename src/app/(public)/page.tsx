import Link from "next/link";
import { cookies } from "next/headers";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Code2,
  Home,
  Layers,
  ShieldCheck,
  Video,
} from "lucide-react";
import { getMiPerfil } from "@/lib/auth/guards";
import { anioMesDeFecha, hoyMontevideoISO, rangoMesISO } from "@/lib/almanaque";
import { cargarDisponibilidadPublica, obtenerAhoraMs } from "@/lib/agenda-server";
import { AlmanaqueAgenda } from "@/components/agenda/AlmanaqueAgenda";
import { MINI_APPS_CATALOGO } from "@/lib/mini-apps";

const modalidades = [
  {
    titulo: "Online en vivo",
    etiqueta: "Zoom / Meet",
    descripcion:
      "Clases individuales con pantalla compartida, código en tiempo real y link directo desde tu portal.",
    detalle: "Sin tiempos de traslado · Todo Uruguay",
    icono: Video,
    color: "text-blue-700 bg-blue-50 border-blue-200",
  },
  {
    titulo: "Sede La Blanqueada",
    etiqueta: "Presencial",
    descripcion:
      "Espacio equipado en La Blanqueada, Montevideo, preparado para robótica, electrónica y práctica guiada.",
    detalle: "Dirección fija · Confirmada dentro del portal",
    icono: Building2,
    color: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  {
    titulo: "A domicilio",
    etiqueta: "Montevideo",
    descripcion:
      "Vamos hasta tu casa en Montevideo con margen automático de traslado para garantizar puntualidad real.",
    detalle: "Buffer automático de 30 min antes y después",
    icono: Home,
    color: "text-amber-700 bg-amber-50 border-amber-200",
  },
];

const planes = [
  {
    nombre: "Clase suelta",
    resumen: "Ideal para preparar un parcial, entrega o despejar dudas puntuales.",
    regla: "Sin compromiso mensual.",
  },
  {
    nombre: "Pack de horas",
    resumen: "Packs de 4, 8 o 12 horas para avanzar con continuidad a tu ritmo.",
    regla: "Si vence con saldo y tenés clase agendada, se extiende automáticamente.",
  },
  {
    nombre: "Abono semestral",
    resumen: "Pago mes a mes para reservar ritmo constante durante todo el semestre.",
    regla: "Las horas no usadas vencen al cierre del semestre; feriados se recuperan.",
  },
];

export default async function PublicHomePage() {
  // Asegurar render dinámico para consultar disponibilidad en vivo y evitar fallos de prerender sin env
  await cookies();

  const ahoraMs = obtenerAhoraMs();
  const hoyISO = hoyMontevideoISO(ahoraMs);
  const { anio, mes } = anioMesDeFecha(hoyISO);
  const { desde, hasta } = rangoMesISO(anio, mes);

  const [disponibilidad, perfil] = await Promise.all([
    cargarDisponibilidadPublica(desde, hasta),
    getMiPerfil().catch(() => null),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base sm:text-lg">Tutorías Híbridas</span>
          </Link>
          <div className="flex items-center gap-3">
            <a
              href="#disponibilidad"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Disponibilidad
            </a>
            <a
              href="#modalidades"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Modalidades
            </a>
            <a
              href="#mini-apps"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Mini-apps
            </a>
            <a
              href="#planes"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Planes
            </a>
            <Link
              href={perfil ? (perfil.rol === "docente" || perfil.rol === "admin" ? "/docente" : "/portal") : "/login"}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shadow-sm shadow-blue-600/20 transition hover:brightness-110"
            >
              {perfil ? "Ir a mi portal" : "Ingresar al portal"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero compacto y vibrante */}
        <section className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-14">
          <div className="rounded-3xl border border-border/80 bg-surface/85 p-6 shadow-sm backdrop-blur-xs sm:p-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3 py-1 text-xs font-medium text-blue-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Programación · Robótica · Apoyo Liceal y Universitario · Montevideo
            </p>
            <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              Clases particulares claras, flexibles y con seguimiento real.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Cursá por Zoom ($ 500/h), en La Blanqueada ($ 600/h) o a domicilio ($ 750/h).
              Consultá el almanaque en vivo y reservá directo desde tu portal.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#disponibilidad"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:brightness-110"
              >
                Ver disponibilidad
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-6 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted"
              >
                Ingresar al portal
              </Link>
            </div>
          </div>
        </section>

        {/* Almanaque de disponibilidad público */}
        <section
          id="disponibilidad"
          className="scroll-mt-20 border-t border-border bg-surface-muted/40 py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-6 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Almanaque de disponibilidad
              </h2>
              <p className="mt-2 text-sm text-muted sm:text-base">
                Solo mostramos bloques libres y ocupados en horario oficial de Uruguay,
                sin exponer nombres ni datos personales de ningún alumno.
              </p>
            </div>

            <AlmanaqueAgenda
              mode="public"
              initialData={disponibilidad}
              initialAnio={anio}
              initialMes={mes}
              initialNowMs={ahoraMs}
              usuarioRol={perfil?.rol ?? null}
            />
          </div>
        </section>

        {/* Modalidades */}
        <section
          id="modalidades"
          className="border-t border-border bg-surface/60 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Tres modalidades nativas
              </h2>
              <p className="mt-2 text-sm text-muted sm:text-base">
                La agenda entiende cada modalidad por separado para evitar solapamientos
                y mostrar siempre la información correcta.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {modalidades.map(({ titulo, etiqueta, descripcion, detalle, icono: Icon, color }) => (
                <article
                  key={titulo}
                  className="flex flex-col rounded-2xl border border-border bg-surface p-6 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${color}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-muted">
                      {etiqueta}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-foreground">{titulo}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                    {descripcion}
                  </p>
                  <p className="mt-5 border-t border-border pt-4 font-mono text-xs text-muted">
                    {detalle}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Mini-apps interactivas */}
        <section
          id="mini-apps"
          className="scroll-mt-20 border-t border-border bg-surface-muted/30 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Mini-apps interactivas
                </h2>
                <p className="mt-2 text-sm text-muted sm:text-base">
                  Visualizadores propios de algoritmos, cartas españolas, TADs, PseudoUY y
                  herramientas en entorno aislado para practicar desde cualquier dispositivo.
                </p>
              </div>
              <Link
                href="/mini-apps"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition hover:opacity-90"
              >
                Ver las {MINI_APPS_CATALOGO.length} mini-apps
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {MINI_APPS_CATALOGO.filter((app) => app.destacado).map((app) => (
                <Link
                  key={app.slug}
                  href={`/mini-apps/${app.slug}`}
                  className="group flex flex-col rounded-2xl border border-border bg-surface p-5 transition hover:border-foreground/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-accent">
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-surface-muted px-2.5 py-0.5 font-mono text-[10px] font-medium text-muted">
                      {app.etiqueta}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground group-hover:text-accent">
                    {app.titulo}
                  </h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
                    {app.descripcion}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                    Abrir laboratorio
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Reglas claras y planes */}
        <section id="planes" className="border-t border-border py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Transparencia desde la primera hora
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                  El saldo de horas no es un número editable a mano: se calcula siempre
                  a partir de un registro inmutable de créditos y débitos en pesos uruguayos
                  (UYU) y horario oficial de Uruguay.
                </p>

                <ul className="mt-6 space-y-4">
                  <li className="flex items-start gap-3 text-sm">
                    <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                    <span>
                      <strong>Cancelación con 60 min:</strong> si avisás antes, no descuenta
                      horas; si es con menos de 60 min, el servidor registra el débito y el
                      docente puede revertirlo en casos justificados.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                    <span>
                      <strong>Privacidad de menores:</strong> domicilios, teléfonos y notas
                      internas docentes nunca se publican ni quedan expuestos en el navegador.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 text-sm">
                    <Layers className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                    <span>
                      <strong>Mini-apps interactivas:</strong> visualizadores de algoritmos,
                      árboles y estructuras de datos ejecutados en entorno aislado.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-1">
                {planes.map((plan) => (
                  <div
                    key={plan.nombre}
                    className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
                  >
                    <h3 className="text-base font-semibold text-foreground">{plan.nombre}</h3>
                    <p className="mt-1.5 text-sm text-muted">{plan.resumen}</p>
                    <p className="mt-3 text-xs font-medium text-accent">{plan.regla}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
          <p>
            Tutorías Híbridas · Programación y Robótica · Horario oficial{" "}
            <span className="font-mono">America/Montevideo</span>
          </p>
          <p>Acceso solo para alumnos, tutores y docentes registrados.</p>
        </div>
      </footer>
    </div>
  );
}
