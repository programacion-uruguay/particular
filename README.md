# Profe.dev — Clases Particulares, Aula Virtual & Algoritmos

Sitio web modular para clases particulares de programación, 100% compatible con **GitHub Pages** y preparado para crecer con nuevas páginas, cursos y módulos interactivos.

## Estructura del proyecto

```text
particular/
├── index.html                  # Página principal (datos de trabajo, horarios y reserva Zoom)
├── pages/                      # Páginas secundarias de la plataforma
│   ├── campus.html             # Aula Virtual estilo Moodle (materiales, apps y gestión docente)
│   └── algoritmos.html         # Visualizador de algoritmos (ABB, ordenamiento, búsqueda binaria)
├── assets/
│   ├── css/
│   │   └── styles.css          # Sistema de diseño y estilos globales
│   ├── js/
│   │   ├── data.js             # Datos, horarios, cursos y generador de salas Zoom / .ics
│   │   ├── app.js              # Lógica principal de reservas y Aula Virtual
│   │   └── algoritmos.js       # Lógica de los visualizadores interactivos
│   └── img/
│       └── hero-workspace.jpg  # Imagen principal
├── server/
│   └── server.js               # Servidor Node.js opcional para conectar Zoom API real
└── README.md
```

## Cómo agregar nuevas páginas o módulos en el futuro

1. Crea el nuevo HTML dentro de `pages/` (ej. `pages/ejercicios.html`) enlazando `../assets/css/styles.css`.
2. Agrega su script específico en `assets/js/` si necesita lógica propia.
3. Añade el enlace en la barra de navegación.

## Cómo ejecutar localmente

```bash
node server/server.js
```

Luego abre `http://localhost:3000`.

## Conectar Zoom real (opcional)

Por defecto, al reservar un horario se genera un enlace de Zoom de demostración y un archivo `.ics` descargable. Para crear reuniones reales en tu cuenta de Zoom mediante Server-to-Server OAuth:

```bash
export ZOOM_ACCOUNT_ID="tu_account_id"
export ZOOM_CLIENT_ID="tu_client_id"
export ZOOM_CLIENT_SECRET="tu_client_secret"
node server/server.js
```
