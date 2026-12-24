# Portal de Tutorías Híbridas

Aplicación v1 para clases particulares de programación, robótica y apoyo en Uruguay (`es-UY`, zona horaria `America/Montevideo`, moneda base `UYU`). Preparada desde el día 1 con `tenant_id` y **Row Level Security (RLS)** en todas las tablas.

> El sitio estático anterior (reservas, campus y visualizadores de algoritmos/TAD) se conserva íntegro en [`legacy/`](./legacy) y se portará como mini-apps aisladas en la Fase 4.

## Stack

- **Frontend:** Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript, Tailwind CSS v4.
- **Backend / BD / Auth:** Supabase (PostgreSQL, Auth email + Google, RLS estricto, ledger inmutable y RPC `security definer`).
- **Validación y pruebas:** Zod, Vitest y pgTAP sobre Supabase local.

## Seguridad y privacidad de menores

- **RLS en todas las tablas** y revocación total de acceso para `anon`.
- **Alcance por docente:** cada docente ve únicamente sus alumnos asignados (`docentes_alumnos`).
- **Separación de columnas:** `alumno` y `tutor` **no** tienen `SELECT` directo sobre `public.alumnos` ni `public.clases`; acceden por vistas/RPC seguras que omiten `nota_interna`, `notas_generales_internas`, teléfonos y domicilios.
- **Usuarios nuevos con Google:** nacen con rol `pendiente` y `activo = false`, sin acceso a ningún dato hasta que el administrador los habilita.
- **Ledger de horas inmutable:** prohibidos `UPDATE`, `DELETE`, `TRUNCATE` e `INSERT` directo desde clientes. El saldo siempre es `SUM(horas_delta)` en `vista_saldos_alumnos`.
- **Buffer automático de traslado:** en clases `domicilio`, un trigger calcula `bloque_inicio_at` / `bloque_fin_at` (±30 min por defecto) y una restricción `EXCLUDE USING GIST` impide solapamientos.

## Requisitos y arranque local

1. Instalar dependencias:
   ```bash
   pnpm install
   ```
2. Copiar variables de entorno (nunca subir `.env.local` al repositorio):
   ```bash
   cp .env.example .env.local
   ```
3. Levantar Supabase local (requiere Docker) y obtener las claves locales:
   ```bash
   pnpm supabase start
   pnpm supabase status -o env
   ```
   Pegar `API_URL`, `ANON_KEY` y `SERVICE_ROLE_KEY` en `.env.local`.
4. Aplicar migraciones, seed y generar tipos TypeScript:
   ```bash
   pnpm supabase db reset
   pnpm db:types
   ```
5. Ejecutar la app:
   ```bash
   pnpm dev
   ```
   Abrir `http://localhost:3000`.

## Cuentas demo locales (`supabase/seed.sql`)

Contraseña para todas: `Demo1234!`

| Correo | Rol | Notas |
|---|---|---|
| `admin@profe.dev` | `admin` | Ve toda la academia y pendientes |
| `docente@profe.dev` | `docente` | Martín Rodríguez (Mateo y Sofía) |
| `docente2@profe.dev` | `docente` | Lucía Pérez (solo Joaquín) |
| `tutor@profe.dev` | `tutor` | Madre vinculada a Mateo (6,5 h) y Sofía (1 h) |
| `sofia@profe.dev` | `alumno` | Alumna vinculada a su propio perfil |
| `pendiente@profe.dev` | `pendiente` | Aguardando aprobación del admin |

> Google OAuth está preparado en `supabase/config.toml` con `enabled = false` en local. Se activa en Supabase Cloud (Fase 4) con las credenciales reales.

## Verificación

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm supabase test db
pnpm build
```
