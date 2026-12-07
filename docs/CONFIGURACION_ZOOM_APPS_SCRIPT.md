# Configurar Zoom Pro real + Email automático con Google Apps Script

Sigue estos 3 pasos (toma ~5 minutos y es 100% gratuito):

## 1. Crear credenciales en Zoom Marketplace (tu cuenta Zoom Pro)
1. Ingresa a [marketplace.zoom.us](https://marketplace.zoom.us/) con tu cuenta **Zoom Pro**.
2. Ve a **Develop → Build App → Server-to-Server OAuth App** y créala (ej. nombre: `Profe.dev Reservas`).
3. Copia tus 3 datos de la pestaña **App Credentials**:
   - `Account ID`
   - `Client ID`
   - `Client Secret`
4. En **Scopes → Add Scopes**, agrega `meeting:write:meeting` (y `meeting:write:meeting:admin` si aparece) y activa la app en **Activation**.

## 2. Publicar el Google Apps Script
1. Entra a [script.google.com](https://script.google.com/) con tu cuenta de Gmail y crea un **Nuevo proyecto**.
2. Pega todo el contenido de `docs/google-apps-script-zoom.gs`.
3. Ve a **Configuración del proyecto (⚙️) → Propiedades de la secuencia de comandos** y agrega:
   - `ZOOM_ACCOUNT_ID`: *(tu Account ID)*
   - `ZOOM_CLIENT_ID`: *(tu Client ID)*
   - `ZOOM_CLIENT_SECRET`: *(tu Client Secret)*
   - `TEACHER_EMAIL`: *(tu correo donde quieres recibir cada reserva)*
4. Haz clic en **Implementar → Nueva implementación → Tipo: Aplicación web**:
   - **Ejecutar como:** `Yo`
   - **Quién tiene acceso:** `Cualquier usuario`
5. Autoriza los permisos (Calendar + Gmail + conexión externa a Zoom) y copia la **URL de la aplicación web** (termina en `/exec`).

## 3. Conectar con tu sitio (`assets/js/data.js`)
1. Abre `assets/js/data.js` y busca `ZOOM_APPS_SCRIPT_URL`.
2. Pega tu URL `/exec` entre las comillas:
   ```js
   const ZOOM_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';
   ```
3. Guarda y sube a GitHub. A partir de ese momento, cada reserva creará una reunión real en tu Zoom Pro, la agendará en tu Google Calendar y enviará un correo automático al padre/alumno y a ti.
