import { GraduationCap } from "lucide-react";
import { requirePortal } from "@/lib/auth/guards";
import { CompletarPerfilForm } from "@/components/portal/CompletarPerfilForm";

export default async function CompletarPerfilPage() {
  const perfil = await requirePortal();

  return (
    <div className="mx-auto max-w-lg py-4">
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Completá tus datos de estudio
            </h1>
            <p className="text-xs text-muted">
              Solo te lo pedimos una vez para preparar mejor tus clases.
            </p>
          </div>
        </div>

        <CompletarPerfilForm
          nombreInicial={perfil.nombre_completo || ""}
          institutoInicial={perfil.instituto}
          carreraInicial={perfil.carrera}
          cursoInicial={perfil.curso}
        />
      </section>
    </div>
  );
}
