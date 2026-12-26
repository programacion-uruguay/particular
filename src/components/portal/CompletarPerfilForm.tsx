"use client";

import { useActionState, useState } from "react";
import { Check, CheckCircle2, Loader2, Plus } from "lucide-react";
import {
  guardarRegistroAlumno,
  type OnboardingState,
} from "@/app/portal/completar-perfil/actions";
import {
  INSTITUTOS_URUGUAY,
  OTRA_CARRERA_ID,
  OTRO_INSTITUTO_ID,
  obtenerCursosPorSeleccion,
  obtenerInstitutoPorId,
  parsearCursosGuardados,
  resolverSeleccionInicial,
} from "@/lib/catalogos/uruguay-educacion";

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
  const seleccion = resolverSeleccionInicial(institutoInicial, carreraInicial);

  const [institutoId, setInstitutoId] = useState<string>(seleccion.institutoId);
  const [institutoCustom, setInstitutoCustom] = useState<string>(
    seleccion.institutoCustom,
  );
  const [carreraId, setCarreraId] = useState<string>(seleccion.carreraId);
  const [carreraCustom, setCarreraCustom] = useState<string>(
    seleccion.carreraCustom,
  );
  const [cursosSeleccionados, setCursosSeleccionados] = useState<string[]>(() =>
    parsearCursosGuardados(cursoInicial),
  );
  const [cursoNuevo, setCursoNuevo] = useState<string>("");

  const [state, action, isPending] = useActionState(
    guardarRegistroAlumno,
    initialState,
  );

  const institutoObj = obtenerInstitutoPorId(institutoId);
  const carrerasDisponibles = institutoObj?.carreras ?? [];
  const cursosSugeridos =
    institutoId && carreraId
      ? obtenerCursosPorSeleccion(institutoId, carreraId)
      : [];

  // Unir cursos sugeridos con cualquier curso personalizado ya marcado
  const todosLosCursosVisibles = Array.from(
    new Set([...cursosSugeridos, ...cursosSeleccionados]),
  );

  const valorInstituto =
    institutoId === OTRO_INSTITUTO_ID
      ? institutoCustom.trim()
      : (institutoObj?.nombre ?? "");

  const carreraObj = carrerasDisponibles.find((c) => c.id === carreraId);
  const valorCarrera =
    carreraId === OTRA_CARRERA_ID
      ? carreraCustom.trim()
      : (carreraObj?.nombre ?? "");

  const valorCursos = cursosSeleccionados.join(", ");

  function handleInstitutoChange(nuevoId: string) {
    setInstitutoId(nuevoId);
    setInstitutoCustom("");
    setCarreraId(nuevoId === OTRO_INSTITUTO_ID ? OTRA_CARRERA_ID : "");
    setCarreraCustom("");
    setCursosSeleccionados([]);
  }

  function handleCarreraChange(nuevaCarreraId: string) {
    setCarreraId(nuevaCarreraId);
    setCarreraCustom("");
    setCursosSeleccionados([]);
  }

  function toggleCurso(curso: string) {
    setCursosSeleccionados((prev) =>
      prev.includes(curso) ? prev.filter((c) => c !== curso) : [...prev, curso],
    );
  }

  function agregarCursoPersonalizado() {
    const limpio = cursoNuevo.trim();
    if (limpio.length < 2) return;
    if (!cursosSeleccionados.includes(limpio)) {
      setCursosSeleccionados((prev) => [...prev, limpio]);
    }
    setCursoNuevo("");
  }

  const puedeEnviar =
    valorInstituto.length >= 2 &&
    valorCarrera.length >= 2 &&
    cursosSeleccionados.length >= 1;

  return (
    <form action={action} className="space-y-5">
      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.error}
        </div>
      ) : null}

      <input type="hidden" name="instituto" value={valorInstituto} />
      <input type="hidden" name="carrera" value={valorCarrera} />
      <input type="hidden" name="curso" value={valorCursos} />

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

      {/* 1. Instituto */}
      <div className="space-y-1.5">
        <label
          htmlFor="select-instituto"
          className="block text-sm font-medium text-foreground"
        >
          1. Instituto (Uruguay)
        </label>
        <select
          id="select-instituto"
          value={institutoId}
          onChange={(e) => handleInstitutoChange(e.target.value)}
          required
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
        >
          <option value="" disabled>
            Elegí tu instituto o centro de estudios...
          </option>
          {INSTITUTOS_URUGUAY.map((inst) => (
            <option key={inst.id} value={inst.id}>
              {inst.nombre}
            </option>
          ))}
          <option value={OTRO_INSTITUTO_ID}>Otro instituto...</option>
        </select>

        {institutoId === OTRO_INSTITUTO_ID ? (
          <input
            type="text"
            value={institutoCustom}
            onChange={(e) => setInstitutoCustom(e.target.value)}
            required
            placeholder="Escribí el nombre de tu instituto o liceo"
            className="mt-2 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        ) : null}
      </div>

      {/* 2. Carrera / Nivel */}
      <div className="space-y-1.5">
        <label
          htmlFor="select-carrera"
          className="block text-sm font-medium text-foreground"
        >
          2. Carrera o nivel
        </label>
        <select
          id="select-carrera"
          value={carreraId}
          onChange={(e) => handleCarreraChange(e.target.value)}
          disabled={!institutoId}
          required
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted"
        >
          <option value="" disabled>
            {institutoId
              ? "Elegí tu carrera o nivel..."
              : "Primero elegí un instituto"}
          </option>
          {carrerasDisponibles.map((car) => (
            <option key={car.id} value={car.id}>
              {car.nombre}
            </option>
          ))}
          {institutoId ? (
            <option value={OTRA_CARRERA_ID}>Otra carrera / nivel...</option>
          ) : null}
        </select>

        {carreraId === OTRA_CARRERA_ID ? (
          <input
            type="text"
            value={carreraCustom}
            onChange={(e) => setCarreraCustom(e.target.value)}
            required
            placeholder="Escribí el nombre de tu carrera o nivel"
            className="mt-2 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        ) : null}
      </div>

      {/* 3. Múltiples cursos */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="block text-sm font-medium text-foreground">
            3. Cursos o materias (podés elegir varios)
          </span>
          {cursosSeleccionados.length > 0 ? (
            <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
              {cursosSeleccionados.length}{" "}
              {cursosSeleccionados.length === 1 ? "seleccionado" : "seleccionados"}
            </span>
          ) : null}
        </div>

        {!carreraId ? (
          <p className="rounded-xl border border-dashed border-border bg-surface-muted/50 px-4 py-3 text-xs text-muted">
            Elegí primero un instituto y una carrera para ver los cursos disponibles.
          </p>
        ) : (
          <div className="space-y-3 rounded-xl border border-border bg-surface-muted/30 p-3.5">
            <div className="flex flex-wrap gap-2">
              {todosLosCursosVisibles.map((curso) => {
                const activo = cursosSeleccionados.includes(curso);
                return (
                  <button
                    key={curso}
                    type="button"
                    onClick={() => toggleCurso(curso)}
                    aria-pressed={activo}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      activo
                        ? "border-accent bg-accent text-white shadow-xs"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    {activo ? (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : null}
                    {curso}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={cursoNuevo}
                onChange={(e) => setCursoNuevo(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    agregarCursoPersonalizado();
                  }
                }}
                placeholder="¿Otra materia? Escribila y tocá +"
                className="flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none transition focus:border-accent"
              />
              <button
                type="button"
                onClick={agregarCursoPersonalizado}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground transition hover:bg-surface-muted"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Agregar
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending || !puedeEnviar}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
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
