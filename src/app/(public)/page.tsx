import Link from "next/link";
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

export default function PublicHomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground text-background">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base sm:text-lg">Tutorías Híbridas</span>
          </Link>
          <div className="flex items-center gap-3">
            <a
              href="#modalidades"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Modalidades
            </a>
            <a
              href="#planes"
              className="hidden text-sm font-medium text-muted hover:text-foreground sm:inline-block"
            >
              Planes
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
            >
              Ingresar al portal
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Programación · Robótica · Apoyo Liceal y Universitario · Montevideo
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              Clases particulares claras, flexibles y con seguimiento real.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Elegí cursar online, en nuestra sede de La Blanqueada o a domicilio.
              Desde el portal privado seguís tu próxima clase, el saldo exacto de horas,
              las devoluciones del docente y mini-apps interactivas de práctica.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-foreground px-6 py-3 text-sm font-semibold text-background transition hover:opacity-90"
              >
                Ingresar al portal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#modalidades"
                className="inline-flex items-center justify-center rounded-xl border border-border bg-surface px-6 py-3 text-sm font-medium text-foreground transition hover:bg-surface-muted"
              >
                Ver las 3 modalidades
              </a>
            </div>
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

        {/* Reglas claras y planes */}
        <section id="planes" className="py-16 sm:py-20">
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
