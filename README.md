# Profe.dev — Clases Particulares & Aula Virtual (Moodle)

Sitio web para clases particulares de programación con página principal informativa, agenda semanal interactiva con reserva automática por Zoom y un Aula Virtual estilo Moodle con materiales y aplicaciones integradas.

## Estructura del proyecto

- `index.html`: Página principal con datos de trabajo (materias, metodología, modalidades/aranceles) y agenda semanal con reserva automática por Zoom.
- `campus.html`: Aula Virtual estilo Moodle con cursos, módulos expandibles, seguimiento de progreso, visor de materiales, aplicaciones interactivas (Sandbox JS, Conversor Numérico, Autoevaluación) y panel de gestión docente.
- `styles.css`: Sistema de diseño responsivo en CSS puro.
- `data.js`: Horarios, cursos, materiales, generación de sala Zoom y descarga de invitaciones `.ics`.
- `app.js`: Lógica de reservas, filtros, progreso en Moodle y aplicaciones interactivas.
- `server.js`: Servidor Node.js ligero (sin dependencias externas) con endpoint `POST /api/zoom-booking` listo para conectar credenciales reales de Zoom.

## Cómo ejecutar localmente

```bash
node server.js
```

Luego abre `http://localhost:3000` en tu navegador.

## Conectar Zoom real (opcional)

Por defecto, al reservar un horario se genera un enlace de Zoom de demostración y un archivo `.ics` descargable para el calendario. Para crear reuniones reales en tu cuenta de Zoom mediante Server-to-Server OAuth, exporta estas variables antes de iniciar `server.js`:

```bash
export ZOOM_ACCOUNT_ID="tu_account_id"
export ZOOM_CLIENT_ID="tu_client_id"
export ZOOM_CLIENT_SECRET="tu_client_secret"
node server.js
```
