import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Code2 } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { getMiPerfil, rutaInicioPorRol } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/env";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const perfil = await getMiPerfil();
  if (perfil) {
    redirect(rutaInicioPorRol(perfil));
  }

  const params = await searchParams;
  const esDesarrollo = process.env.NODE_ENV === "development";
  const supabaseConfigurado = isSupabaseConfigured();

  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al inicio
        </Link>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Ingresar al portal</h1>
              <p className="text-xs text-muted">
                Docentes, alumnos y tutores · America/Montevideo
              </p>
            </div>
          </div>

          {!supabaseConfigurado ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900"
            >
              <strong className="block font-semibold">
                Falta conectar Supabase en Vercel
              </strong>
              Cargá{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              en <strong>Settings → Environment Variables</strong> y hacé{" "}
              <strong>Redeploy</strong>.
            </div>
          ) : null}

          {params.error === "callback" ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              No se pudo completar el inicio de sesión externo. Intentá de nuevo.
            </div>
          ) : null}

          <LoginForm nextPath={params.next} />

          <p className="mt-6 rounded-xl bg-surface-muted px-4 py-3 text-xs leading-relaxed text-muted">
            No hay registro abierto con contraseña. Si sos alumno o tutor, tu cuenta se
            crea por invitación docente; si entrás con Google por primera vez, queda{" "}
            <strong className="text-foreground">pendiente de aprobación</strong> sin acceso
            a datos hasta que el administrador la habilite.
          </p>
        </section>

        {esDesarrollo ? (
          <aside className="mt-5 rounded-2xl border border-dashed border-border bg-surface/70 p-4 text-xs text-muted">
            <p className="font-semibold text-foreground">
              Accesos demo locales (clave: <code className="font-mono">Demo1234!</code>)
            </p>
            <ul className="mt-2 grid gap-1 font-mono">
              <li>admin@profe.dev · Admin</li>
              <li>docente@profe.dev · Docente</li>
              <li>tutor@profe.dev · Tutor (2 hijos)</li>
              <li>sofia@profe.dev · Alumno</li>
              <li>pendiente@profe.dev · Pendiente</li>
            </ul>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
