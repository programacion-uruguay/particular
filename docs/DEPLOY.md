# Guía de despliegue · Supabase Cloud + Vercel

Esta guía publica el **Portal de Tutorías Híbridas** en una URL pública `https://...vercel.app` (plan gratuito en ambos servicios). **Nunca pegues claves ni contraseñas en el chat ni en GitHub.**

---

## Paso 1 · Crear el proyecto en Supabase

1. Entrá a [supabase.com](https://supabase.com/) e iniciá sesión.
2. Creá un **New project**:
   - **Region:** `South America (São Paulo)` (`sa-east-1`), la más cercana a Uruguay.
   - Guardá la contraseña de la base de datos en un gestor de contraseñas.
3. Cuando termine de crearse, copiá estos valores desde **Project Settings → API** (o **API Keys**):
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role / secret key** → `SUPABASE_SERVICE_ROLE_KEY` *(privada, solo servidor)*

---

## Paso 2 · Crear las tablas, tu usuario admin y el tenant principal

1. Abrí **SQL Editor → New query** en Supabase.
2. Ejecutá en orden las migraciones:
   - [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql)
   - [`supabase/migrations/0002_autoregistro_alumno.sql`](../supabase/migrations/0002_autoregistro_alumno.sql)
   - [`supabase/migrations/0003_agenda_clases.sql`](../supabase/migrations/0003_agenda_clases.sql)
   - [`supabase/migrations/0004_almanaque_agenda_alumno.sql`](../supabase/migrations/0004_almanaque_agenda_alumno.sql)
   - [`supabase/migrations/0005_horarios_sabado_domicilio_min2h.sql`](../supabase/migrations/0005_horarios_sabado_domicilio_min2h.sql)
   - [`supabase/migrations/0006_horarios_lun_sab_7a23_casa_lv_7a12.sql`](../supabase/migrations/0006_horarios_lun_sab_7a23_casa_lv_7a12.sql)
   - [`supabase/migrations/0007_zoom_links_y_notificaciones.sql`](../supabase/migrations/0007_zoom_links_y_notificaciones.sql)
   - [`supabase/migrations/0008_catalogo_mini_apps.sql`](../supabase/migrations/0008_catalogo_mini_apps.sql)
   - [`supabase/migrations/0009_portal_guardar_zoom.sql`](../supabase/migrations/0009_portal_guardar_zoom.sql)
3. Andá a **Authentication → Users → Add user → Create new user**:
   - Cargá tu correo y una contraseña fuerte.
   - Activá **Auto Confirm User**.
4. Volvé a **SQL Editor → New query**, pegá [`supabase/bootstrap_cloud.sql`](../supabase/bootstrap_cloud.sql), reemplazá `REEMPLAZAR_CON_TU_EMAIL` por tu correo del paso anterior y ejecutalo.
   - Debería mostrar `Bootstrap completado: tenant_id=...`.
   - Este script es idempotente: se puede volver a correr sin duplicar datos (y carga horarios iniciales L-V y Sáb si todavía no existen).

---

## Paso 3 · Publicar en Vercel

1. Entrá a [vercel.com/new](https://vercel.com/new) e importá el repositorio **`programacion-uruguay/particular`**.
2. Framework preset: **Next.js** (se detecta automático).
3. En **Environment Variables**, agregá estas variables para **Production** (y opcionalmente **Preview**):
   - `NEXT_PUBLIC_SUPABASE_URL` = tu Project URL de Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = tu anon / publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` = tu service_role / secret key
   - *(Opcional)* `NEXT_PUBLIC_SITE_URL` = tu URL final de Vercel (si la omitís, la app la autodetecta automáticamente con `VERCEL_PROJECT_PRODUCTION_URL`).
   - *(Para Zoom real + Google Calendar + Emails)* `ZOOM_APPS_SCRIPT_URL` = URL `/exec` de tu Web App de Google Apps Script ([`docs/google-apps-script-zoom.gs`](google-apps-script-zoom.gs)). También sincroniza disponibilidad ocupada en el almanaque (reemplaza/fallback de `GOOGLE_CALENDAR_AVAILABILITY_URL`).
   - *(Opcional)* `TEACHER_NOTIFICATION_EMAIL` = email destino del docente (por defecto `carlosalesanchez@gmail.com`).
4. Hacé clic en **Deploy**.
5. Al terminar, Vercel te muestra tu URL pública (ej. `https://particular.vercel.app`). Cada `git push` a `main` la actualiza automáticamente.

---

## Paso 4 · Configurar URLs de retorno en Supabase (y Google opcional)

1. En Supabase, andá a **Authentication → URL Configuration**:
   - **Site URL:** `https://tu-app.vercel.app`
   - **Redirect URLs:** agregá `https://tu-app.vercel.app/**`
2. *(Opcional, para activar el botón "Continuar con Google")*:
   - En [Google Cloud Console](https://console.cloud.google.com/apis/credentials), creá un **OAuth Client ID** (tipo *Web application*) con Redirect URI autorizada:
     `https://<tu-project-ref>.supabase.co/auth/v1/callback`
   - En Supabase, andá a **Authentication → Sign In / Providers → Google**, activalo y pegá el Client ID y Client Secret.
   - Quien entre por primera vez con Google queda como **`pendiente`** sin acceso a datos hasta que lo apruebes.

---

## Nota sobre GitHub Pages (`github.io`)

El sitio estático anterior quedó guardado en [`legacy/`](../legacy) y sigue accesible en `github.io/particular/legacy/`. La app nueva usa renderizado en servidor y cookies seguras (Next.js + Supabase), por lo que su URL oficial es la de **Vercel**. Si querés, podés desactivar GitHub Pages en **Settings → Pages** del repositorio.
