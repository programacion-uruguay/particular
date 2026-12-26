"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  guardarRegistroAlumno,
  type OnboardingState,
} from "@/app/portal/completar-perfil/actions";

const initialState: OnboardingState = { error: null };

export function CompletarPerfilForm({
  nombreInicial,
  institutoInicial,
  carreraInicial,
  cursoInicial,
}: {
  nombreInicial: string;
  institutoInicial?: string | null;
  carreraInicial?: string | null;
  cursoInicial?: string | null;
}) {
  const [state, action, isPending] = useActionState(
    guardarRegistroAlumno,
    initialState,
  );

  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.error}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="nombre_completo"
          className="block text-sm font-medium text-foreground"
        >
          Nombre completo
        </label>
        <input
          id="nombre_completo"
          name="nombre_completo"
          type="text"
          required
          defaultValue={nombreInicial}
          placeholder="Ej. Sofía Gómez"
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="instituto"
          className="block text-sm font-medium text-foreground"
        >
          Instituto o centro de estudios
        </label>
        <input
          id="instituto"
          name="instituto"
          type="text"
          required
          defaultValue={institutoInicial ?? ""}
          placeholder="Ej. FING - UDELAR, ORT, UTEC, UTU, Liceo"
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="carrera"
          className="block text-sm font-medium text-foreground"
        >
          Carrera o nivel
        </label>
        <input
          id="carrera"
          name="carrera"
          type="text"
          required
          defaultValue={carreraInicial ?? ""}
          placeholder="Ej. Ingeniería en Computación, Tecnólogo, Bachillerato"
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="curso"
          className="block text-sm font-medium text-foreground"
        >
          Curso o materia
        </label>
        <input
          id="curso"
          name="curso"
          type="text"
          required
          defaultValue={cursoInicial ?? ""}
          placeholder="Ej. Programación 1, Estructuras de Datos, Robótica"
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        )}
        Guardar y entrar al portal
      </button>
    </form>
  );
}
