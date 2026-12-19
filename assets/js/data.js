/**
 * data.js — Datos centrales de Clases Particulares, Horarios Zoom y Aula Virtual (Moodle)
 * Los datos se persisten localmente en localStorage y pueden conectarse a server.js para Zoom API real.
 */

const STORAGE_KEYS = {
  SLOTS: 'profe_particular_slots_v3',
  BOOKINGS: 'profe_particular_bookings_v2',
  COMPLETED: 'profe_particular_completed_v1',
  COURSES: 'profe_particular_courses_v1',
  USERS: 'profe_particular_users_v1',
  CURRENT_USER: 'profe_particular_current_user_v1'
};

const DEFAULT_SLOTS = [];

const DEFAULT_COURSES = [
  {
    id: 'prog1',
    title: 'Programación 1 (Python)',
    level: 'Inicial · Secundaria / UTU / Facultad',
    description: 'Fundamentos de programación estructurada: variables, condicionales, ciclos, funciones, listas y diccionarios.',
    modules: [
      {
        id: 'm1-intro',
        title: 'Módulo 1: Variables, Tipos y Condicionales',
        subtitle: 'Primeros pasos en Python y pensamiento lógico',
        materials: [
          {
            id: 'mat-py-1',
            type: 'Guía PDF',
            title: 'Resumen de sintaxis básica en Python',
            content: 'En Python no es necesario declarar el tipo de variable explícitamente:\n\nnombre = "Sofía"\nedad = 19\npromedio = 8.5\n\nCondicionales:\nif edad >= 18:\n    print("Mayor de edad")\nelif edad >= 13:\n    print("Adolescente")\nelse:\n    print("Menor")\n\nTip de examen: recuerda la indentación de 4 espacios y usar == para comparar (no =).'
          },
          {
            id: 'mat-py-2',
            type: 'Práctico',
            title: 'Práctico 1: 8 ejercicios de lógica condicional',
            content: '1. Leer dos números e imprimir el mayor.\n2. Determinar si un año es bisiesto.\n3. Calcular el precio final con descuento del 15% si la compra supera $2000 UYU.\n4. Validar si tres lados forman un triángulo válido.\n5. Clasificar una nota (0 a 12) según escala de aprobación.'
          }
        ]
      },
      {
        id: 'm1-ciclos',
        title: 'Módulo 2: Ciclos (for / while) y Funciones',
        subtitle: 'Iteración, acumuladores, banderas y modularización',
        materials: [
          {
            id: 'mat-py-3',
            type: 'Guía PDF',
            title: 'Patrones clásicos con ciclos: contadores y máximos',
            content: 'Ejemplo para encontrar el máximo en una lista sin usar max():\n\ndef buscar_maximo(numeros):\n    if len(numeros) == 0:\n        return None\n    mayor = numeros[0]\n    for n in numeros:\n        if n > mayor:\n            mayor = n\n    return mayor'
          },
          {
            id: 'mat-py-4',
            type: 'App',
            title: 'Abrir Consola de Práctica en la pestaña Aplicaciones',
            actionTab: 'apps',
            content: 'Usa la Consola JS / Sandbox en la pestaña Aplicaciones para probar algoritmos de ciclos y funciones en tiempo real.'
          }
        ]
      }
    ],
    quiz: [
      {
        question: '¿Qué imprime `print(10 // 3)` en Python 3?',
        options: ['3.33', '3', '1', 'Error de tipo'],
        correct: 1,
        explanation: 'El operador `//` realiza división entera (floor division), descartando la parte decimal.'
      },
      {
        question: '¿Cuál es el índice del último elemento de una lista `L` de largo 5?',
        options: ['5', '4', '0', '-5'],
        correct: 1,
        explanation: 'Las listas comienzan en índice 0, por lo tanto los índices válidos son 0, 1, 2, 3 y 4.'
      }
    ]
  },
  {
    id: 'eda',
    title: 'Estructuras de Datos y Algoritmos',
    level: 'Universitario · FING / ORT / UCU',
    description: 'Complejidad temporal O(n), recursión, listas enlazadas, pilas, colas, árboles binarios y grafos en Java o C++.',
    modules: [
      {
        id: 'm2-rec',
        title: 'Módulo 1: Recursión y Análisis O(n)',
        subtitle: 'Caso base, paso recursivo y árboles de llamadas',
        materials: [
          {
            id: 'mat-eda-1',
            type: 'Guía PDF',
            title: 'Guía de Recursión y Búsqueda Binaria',
            content: 'Búsqueda binaria iterativa (O(log n)):\n\nint binarySearch(int arr[], int n, int target) {\n  int low = 0, high = n - 1;\n  while (low <= high) {\n    int mid = low + (high - low) / 2;\n    if (arr[mid] == target) return mid;\n    if (arr[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}'
          },
          {
            id: 'mat-eda-2',
            type: 'Práctico',
            title: 'Ejercicios tipo parcial: Punteros y Listas Enlazadas',
            content: 'A) Implementar insertarAlFinal(Nodo*& lista, int valor).\nB) Contar nodos recursivamente.\nC) Invertir una lista enlazada in-place en O(n) tiempo y O(1) espacio.'
          }
        ]
      }
    ],
    quiz: [
      {
        question: '¿Cuál es la complejidad temporal promedio de la búsqueda binaria en un arreglo ordenado de tamaño n?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correct: 1,
        explanation: 'En cada comparación se descarta la mitad del espacio de búsqueda, resultando en O(log n).'
      }
    ]
  },
  {
    id: 'web',
    title: 'Desarrollo Web (HTML, CSS, JS)',
    level: 'Todos los niveles · Proyectos y Obligatorios',
    description: 'Maquetación moderna con Flexbox y Grid, manipulación del DOM, fetch API y buenas prácticas.',
    modules: [
      {
        id: 'm3-dom',
        title: 'Módulo 1: HTML Semántico, CSS Grid y DOM',
        subtitle: 'Construcción de interfaces responsivas e interactivas',
        materials: [
          {
            id: 'mat-web-1',
            type: 'Guía PDF',
            title: 'Cheat Sheet: Flexbox vs CSS Grid',
            content: 'Usa Flexbox para alinear elementos en una dimensión (fila o columna, ej. barras de navegación).\nUsa CSS Grid para layouts bidimensionales (filas y columnas simultáneas, ej. grillas de tarjetas o calendarios).'
          }
        ]
      }
    ],
    quiz: [
      {
        question: '¿Qué método de JavaScript selecciona el primer elemento que coincide con un selector CSS?',
        options: ['document.getElementsByClassName()', 'document.querySelector()', 'document.querySelectorAll()', 'document.find()'],
        correct: 1,
        explanation: '`querySelector()` retorna el primer Element dentro del documento que coincide con el selector especificado.'
      }
    ]
  },
  {
    id: 'sql',
    title: 'Bases de Datos (SQL)',
    level: 'UTU / Facultad · Modelado y Consultas',
    description: 'Modelo Entidad-Relación, normalización (1FN, 2FN, 3FN), JOINs, subconsultas y agregaciones.',
    modules: [
      {
        id: 'm4-sql',
        title: 'Módulo 1: SELECT, JOIN y GROUP BY',
        subtitle: 'Consultas relacionales paso a paso',
        materials: [
          {
            id: 'mat-sql-1',
            type: 'Guía PDF',
            title: 'Orden lógico de ejecución en SQL',
            content: 'Aunque escribimos SELECT primero, el motor SQL evalúa en este orden:\n1. FROM / JOIN\n2. WHERE\n3. GROUP BY\n4. HAVING\n5. SELECT\n6. ORDER BY\n7. LIMIT'
          }
        ]
      }
    ],
    quiz: [
      {
        question: '¿Qué cláusula se utiliza para filtrar grupos creados por `GROUP BY`?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'FILTER'],
        correct: 1,
        explanation: '`WHERE` filtra filas antes de agrupar; `HAVING` filtra grupos después de aplicar `GROUP BY`.'
      }
    ]
  },
  {
    id: 'prog_av',
    title: 'Programación Avanzada / POO (.NET, Java, C++)',
    level: 'FING / Tecnólogo / ORT / UCU / UDE',
    description: 'Programación Orientada a Objetos, UML, patrones, SOLID, APIs REST, Java EE / .NET (C#) y PHP.',
    modules: [
      {
        id: 'm5-poo',
        title: 'Módulo 1: POO, Herencia, Polimorfismo y SOLID',
        subtitle: 'Diseño modular y buenas prácticas',
        materials: [
          {
            id: 'mat-poo-1',
            type: 'Guía PDF',
            title: 'Resumen de principios SOLID y patrones frecuentes',
            content: 'S — Single Responsibility: una clase, una única razón de cambio.\nO — Open/Closed: abierto a extensión, cerrado a modificación.\nL — Liskov Substitution.\nI — Interface Segregation.\nD — Dependency Inversion.'
          }
        ]
      }
    ],
    quiz: [
      {
        question: '¿Qué principio SOLID indica que debemos depender de abstracciones (interfaces) y no de implementaciones concretas?',
        options: ['Single Responsibility', 'Open/Closed', 'Dependency Inversion', 'Interface Segregation'],
        correct: 2,
        explanation: 'Dependency Inversion (D) promueve acoplarse a interfaces o clases abstractas.'
      }
    ]
  }
];

function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function saveState(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function getNextDateForOffset(dayOffset, timeStr) {
  const now = new Date();
  const target = new Date(now);
  const currentDay = now.getDay(); // 0=Dom, 1=Lun...
  let diff = dayOffset - currentDay;
  if (diff <= 0) diff += 7;
  target.setDate(now.getDate() + diff);
  const [hours, minutes] = timeStr.split(':').map(Number);
  target.setHours(hours, minutes, 0, 0);
  return target;
}

function formatICSDate(date) {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

// Pega aquí la URL de tu Google Apps Script (/exec) para crear reuniones reales de Zoom Pro y enviar emails:
const ZOOM_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzbwkKjvUlsKkydLJbYwREvs2Ku93RngVt8zB2Eq9ZZ24lUAkcoYSHfs8_NObKqEpBOOg/exec';

function generateZoomMeetingLocal(slot, studentName, subject) {
  const rand9 = Math.floor(100000000 + Math.random() * 900000000);
  const passcode = Math.floor(100000 + Math.random() * 900000);
  const meetingId = `${String(rand9).slice(0, 3)} ${String(rand9).slice(3, 6)} ${String(rand9).slice(6, 9)}`;
  const joinUrl = `https://zoom.us/j/${rand9}?pwd=${passcode}`;
  return {
    meetingId,
    numericId: rand9,
    passcode: String(passcode),
    joinUrl,
    topic: `Clase Particular: ${subject} (${studentName})`
  };
}

function downloadICSFile(booking) {
  const startDate = new Date(booking.startISO);
  const endDate = new Date(booking.endISO);
  const isZoom = Boolean(
    booking.zoom &&
    booking.zoom.joinUrl &&
    (!booking.modality || booking.modality.includes('Zoom'))
  );
  const summary = (booking.zoom && booking.zoom.topic) || `Clase Particular (${booking.modality || 'Profe.dev'}): ${booking.subject || 'Programación'}`;
  const locationText = isZoom
    ? booking.zoom.joinUrl
    : (booking.studentAddress
        ? `${booking.modality || 'A domicilio'} — ${booking.studentAddress}`
        : (booking.modality || 'Montevideo'));
  const descLines = isZoom
    ? `Clase particular por Zoom.\\nEnlace: ${booking.zoom.joinUrl}\\nID: ${booking.zoom.meetingId}\\nCódigo: ${booking.zoom.passcode}`
    : `Modalidad: ${booking.modality || 'Presencial'}${booking.studentAddress ? '\\nDirección: ' + booking.studentAddress : ''}\\nMateria: ${booking.subject || 'Programación'}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Profe.dev//Clases Particulares//ES',
    'BEGIN:VEVENT',
    `UID:${booking.id}@profe.dev`,
    `DTSTAMP:${formatICSDate(new Date())}`,
    `DTSTART:${formatICSDate(startDate)}`,
    `DTEND:${formatICSDate(endDate)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${descLines}`,
    `LOCATION:${locationText}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clase-${booking.slotId || booking.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ==========================================================================
   Autenticación de Usuarios (100% estático en localStorage para GitHub Pages)
   ========================================================================== */

function getCurrentUser() {
  return loadState(STORAGE_KEYS.CURRENT_USER, null);
}

function registerUser({ name, email, password, level, phone, address }) {
  const users = loadState(STORAGE_KEYS.USERS, []);
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();
  const cleanAddress = (address || '').trim();
  if (cleanEmail && users.some(u => u.email === cleanEmail)) {
    return { ok: false, error: 'Ya existe un usuario registrado con ese correo.' };
  }
  const newUser = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: cleanEmail,
    phone: cleanPhone,
    address: cleanAddress,
    password,
    level: level || 'General'
  };
  users.push(newUser);
  saveState(STORAGE_KEYS.USERS, users);
  const sessionUser = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    phone: newUser.phone,
    address: newUser.address,
    level: newUser.level
  };
  saveState(STORAGE_KEYS.CURRENT_USER, sessionUser);
  return { ok: true, user: sessionUser };
}

function loginUser({ email, password }) {
  const users = loadState(STORAGE_KEYS.USERS, []);
  const cleanEmail = email.trim().toLowerCase();
  const found = users.find(u => u.email === cleanEmail && u.password === password);
  if (!found) {
    return { ok: false, error: 'Correo o contraseña incorrectos.' };
  }
  const sessionUser = {
    id: found.id,
    name: found.name,
    email: found.email,
    phone: found.phone || '',
    address: found.address || '',
    level: found.level,
    institute: found.institute || '',
    career: found.career || '',
    subjects: found.subjects || [],
    onboardingDone: !!found.onboardingDone
  };
  saveState(STORAGE_KEYS.CURRENT_USER, sessionUser);
  return { ok: true, user: sessionUser };
}

function logoutUser() {
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}

// Client ID de Google Cloud Console (OAuth 2.0 Web) para Google Sign-In real:
const GOOGLE_CLIENT_ID = '502073805478-k12vghr7753lp7a3rlffanka2ijiv1d6.apps.googleusercontent.com';

function decodeJwtPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function loginWithGoogleProfile({ name, email, picture }) {
  const users = loadState(STORAGE_KEYS.USERS, []);
  const cleanEmail = email.trim().toLowerCase();
  let user = users.find(u => u.email === cleanEmail);
  if (!user) {
    user = {
      id: `usr-g-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      phone: '',
      password: '',
      level: 'Google',
      provider: 'google',
      picture: picture || '',
      institute: '',
      career: '',
      subjects: [],
      onboardingDone: false
    };
    users.push(user);
    saveState(STORAGE_KEYS.USERS, users);
  }
  const sessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    address: user.address || '',
    level: user.level,
    provider: 'google',
    picture: picture || user.picture || '',
    institute: user.institute || '',
    career: user.career || '',
    subjects: user.subjects || [],
    onboardingDone: !!user.onboardingDone
  };
  saveState(STORAGE_KEYS.CURRENT_USER, sessionUser);
  return { ok: true, user: sessionUser };
}

const INSTITUTES_DATA = {
  'Udelar — FING': [
    'Ingeniería en Computación (5 años)',
    'Analista en Computación (3 años)'
  ],
  'Udelar / UTU — Tecnólogo en Informática': [
    'Tecnólogo en Informática (3 años / 6 semestres)'
  ],
  'UTU — Cursos Técnicos Terciarios (CTT)': [
    'CTT Redes y Software',
    'Programación (Bachillerato / EMT)'
  ],
  'Universidad ORT Uruguay': [
    'Analista Programador / AI Software Developer',
    'Analista en Tecnologías de la Información',
    'Ingeniería en Sistemas',
    'Licenciatura en Sistemas'
  ],
  'Universidad Católica (UCU)': [
    'Tecnicatura en Desarrollador de Software (2 años)',
    'Analista en Informática (3 años)',
    'Ingeniería en Informática'
  ],
  'Universidad de la Empresa (UDE)': [
    'Analista en Tecnología Informática (2 años)',
    'Analista en Ingeniería Informática (3 años)'
  ]
};

const SUBJECTS_LIST = [
  'Programación 1 / Principios (Pseudocódigo, Python, C)',
  'Programación 2 / EDA / Algoritmos (C/C++, Java, C#)',
  'Programación 3 y 4 / POO / Avanzada (.NET, Java, PHP)',
  'Desarrollo Web (HTML, CSS, JS, React, Node)',
  'Bases de Datos (SQL, T-SQL, NoSQL)'
];

function updateUserAcademicProfile(email, { institute, career, subjects, phone }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = typeof phone === 'string' ? phone.trim() : undefined;
  const users = loadState(STORAGE_KEYS.USERS, []);
  const updatedUsers = users.map(u => {
    if (u.email === cleanEmail) {
      return {
        ...u,
        institute,
        career,
        subjects,
        ...(cleanPhone !== undefined ? { phone: cleanPhone } : {}),
        onboardingDone: true
      };
    }
    return u;
  });
  saveState(STORAGE_KEYS.USERS, updatedUsers);

  const curr = getCurrentUser();
  if (curr && curr.email === cleanEmail) {
    const nextCurr = {
      ...curr,
      institute,
      career,
      subjects,
      ...(cleanPhone !== undefined ? { phone: cleanPhone } : {}),
      onboardingDone: true
    };
    saveState(STORAGE_KEYS.CURRENT_USER, nextCurr);
    return nextCurr;
  }
  return curr;
}

function updateUserContact(userId, { email, phone, address }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();
  const cleanAddress = typeof address === 'string' ? address.trim() : '';
  const users = loadState(STORAGE_KEYS.USERS, []);
  const updatedUsers = users.map(u => {
    if (u.id === userId || (cleanEmail && u.email === cleanEmail)) {
      return {
        ...u,
        email: cleanEmail || u.email,
        phone: cleanPhone || u.phone || '',
        address: cleanAddress || u.address || ''
      };
    }
    return u;
  });
  saveState(STORAGE_KEYS.USERS, updatedUsers);

  const curr = getCurrentUser();
  if (curr && (curr.id === userId || (cleanEmail && curr.email === cleanEmail))) {
    const nextCurr = {
      ...curr,
      email: cleanEmail || curr.email,
      phone: cleanPhone || curr.phone || '',
      address: cleanAddress || curr.address || ''
    };
    saveState(STORAGE_KEYS.CURRENT_USER, nextCurr);
    return nextCurr;
  }
  return curr;
}

function getWeekMonday(weekOffset = 0) {
  const now = new Date();
  const day = now.getDay(); // 0=Dom, 1=Lun...
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMon + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

const SUBJECT_TO_COURSE_ID = {
  // Nombres actuales
  'Programación 1 / Principios (Pseudocódigo, Python, C)': 'prog1',
  'Programación 2 / EDA / Algoritmos (C/C++, Java, C#)': 'eda',
  'Programación 3 y 4 / POO / Avanzada (.NET, Java, PHP)': 'prog_av',
  'Desarrollo Web (HTML, CSS, JS, React, Node)': 'web',
  'Bases de Datos (SQL, T-SQL, NoSQL)': 'sql',
  // Compatibilidad con perfiles guardados anteriormente
  'Programación 1': 'prog1',
  'Estructuras de Datos y Algoritmos': 'eda',
  'Desarrollo Web (HTML/CSS/JS)': 'web',
  'Bases de Datos (SQL)': 'sql'
};

function getUserAllowedCourseIds(user = getCurrentUser()) {
  if (!user) return null;
  if (!Array.isArray(user.subjects) || user.subjects.length === 0) return [];
  return [...new Set(user.subjects.map(s => SUBJECT_TO_COURSE_ID[s]).filter(Boolean))];
}

const STUDENT_APPS_CATALOG = [
  {
    title: 'Árbol Binario de Búsqueda (ABB)',
    file: 'abb.cpp',
    folder: 'TADs & Estructuras',
    tag: 'TAD Completo',
    icon: '🌳',
    desc: 'Insertar, Pertenece, Eliminar, Mín/Máx y recorridos Pre, In y PostOrden.',
    href: 'pages/algoritmos.html?tab=bst',
    courses: ['eda']
  },
  {
    title: 'Lista Enlazada (TAD)',
    file: 'lista_enlazada.cpp',
    folder: 'TADs & Estructuras',
    tag: 'struct nodoLista',
    icon: '🔗',
    desc: 'Nodos, punteros y procedimientos void por referencia.',
    href: 'pages/algoritmos.html?tab=list',
    courses: ['eda']
  },
  {
    title: 'Lista Ordenada',
    file: 'lista_ordenada.cpp',
    folder: 'TADs & Estructuras',
    tag: 'Ordenada',
    icon: '📑',
    desc: 'Inserción y búsqueda ordenada paso a paso.',
    href: 'pages/tad-lista-ordenada.html',
    courses: ['eda']
  },
  {
    title: 'HashTable (Cubetas)',
    file: 'hashtable.cpp',
    folder: 'TADs & Estructuras',
    tag: 'O(1) Promedio',
    icon: '#️⃣',
    desc: 'Función hash h(x) = |x| % M y resolución de colisiones.',
    href: 'pages/tad-hashtable.html',
    courses: ['eda']
  },
  {
    title: 'Cola (Queue)',
    file: 'cola_fifo.cpp',
    folder: 'TADs & Estructuras',
    tag: 'FIFO',
    icon: '🚶',
    desc: 'Encolar por fondo y desencolar por frente.',
    href: 'pages/tad-cola.html',
    courses: ['eda']
  },
  {
    title: 'Pila (Stack)',
    file: 'pila_lifo.cpp',
    folder: 'TADs & Estructuras',
    tag: 'LIFO',
    icon: '📚',
    desc: 'Apilar y desapilar siempre desde el tope.',
    href: 'pages/tad-pila.html',
    courses: ['eda']
  },
  {
    title: 'Tabla de TADs',
    file: 'tabla_tads.md',
    folder: 'Algoritmos & Complejidad',
    tag: 'Comparativa',
    icon: '📊',
    desc: 'Caso promedio vs peor caso de todos los TADs.',
    href: 'pages/tabla-tad.html',
    courses: ['eda']
  },
  {
    title: 'Ordenamiento con Cartas',
    file: 'ordenamiento_cartas.js',
    folder: 'Algoritmos & Complejidad',
    tag: 'Tutorial + Debugger',
    icon: '🃏',
    desc: 'Burbuja, Selección, Inserción, QuickSort y Merge Sort paso a paso.',
    href: 'pages/ordenamiento-cartas.html',
    courses: ['prog1', 'eda']
  },
  {
    title: 'Búsqueda Binaria con Cartas',
    file: 'busqueda_binaria.js',
    folder: 'Algoritmos & Complejidad',
    tag: 'O(log n) Visual',
    icon: '🔍',
    desc: 'Visualiza izq, medio y der paso a paso con cartas españolas.',
    href: 'pages/busqueda-binaria-cartas.html',
    courses: ['prog1', 'eda']
  },
  {
    title: 'PseudoUY',
    file: 'pseudouy.psc',
    folder: 'Lenguaje & Práctica',
    tag: 'Pseudocódigo',
    icon: '🧩',
    desc: 'Escribe y ejecuta pseudocódigo compatible con PSeInt (Algoritmo, Leer, Escribir, Si, Para).',
    href: 'pages/pseint.html',
    courses: ['prog1']
  },
  {
    title: 'Sandbox de Algoritmos (JS)',
    file: 'sandbox_js.js',
    folder: 'Lenguaje & Práctica',
    tag: 'En vivo',
    icon: '💻',
    desc: 'Escribe y ejecuta código JavaScript con consola integrada.',
    href: 'pages/campus.html?tab=apps',
    courses: ['prog1', 'eda', 'prog_av', 'web']
  },
  {
    title: 'Conversor Numérico',
    file: 'conversor_bases.tool',
    folder: 'Lenguaje & Práctica',
    tag: 'Base 2/10/16',
    icon: '🔢',
    desc: 'Convierte entre Decimal, Binario y Hexadecimal al instante.',
    href: 'pages/campus.html?tab=apps',
    courses: ['prog1', 'eda']
  },
  {
    title: 'Autoevaluación Rápida',
    file: 'autoevaluacion.quiz',
    folder: 'Lenguaje & Práctica',
    tag: 'Práctica',
    icon: '✅',
    desc: 'Preguntas tipo parcial del curso seleccionado con corrección.',
    href: 'pages/campus.html?tab=apps',
    courses: ['prog1', 'eda', 'prog_av', 'web', 'sql']
  }
];

const VISUAL_MATERIALS_CATALOG = [
  {
    id: 'ordenamiento-cartas',
    title: 'Ordenamiento con Cartas Españolas',
    subtitle: 'Simulador paso a paso de Burbuja, Selección, Inserción, QuickSort y Merge Sort con código en C++, Java, Python y PSeInt.',
    tag: 'Debugger paso a paso',
    levelLabel: 'Programación 1 · EDA',
    levelTone: 'prog1',
    bentoSpan: 'wide',
    previewType: 'cards-sort',
    href: 'pages/ordenamiento-cartas.html',
    courses: ['prog1', 'eda']
  },
  {
    id: 'tad-pila',
    title: 'Visualizador TAD Pila (LIFO)',
    subtitle: 'Apilar y desapilar elementos desde el tope en tiempo O(1) con traza de punteros.',
    tag: 'O(1) Tope',
    levelLabel: 'Prog. 2 · EDA',
    levelTone: 'eda',
    bentoSpan: 'normal',
    previewType: 'stack-lifo',
    href: 'pages/tad-pila.html',
    courses: ['eda']
  },
  {
    id: 'busqueda-binaria',
    title: 'Búsqueda Binaria con Cartas',
    subtitle: 'Visualizá los índices izq, medio y der reduciendo el rango de búsqueda a la mitad en cada paso.',
    tag: 'O(log n)',
    levelLabel: 'Programación 1 · EDA',
    levelTone: 'prog1',
    bentoSpan: 'normal',
    previewType: 'binary-search',
    href: 'pages/busqueda-binaria-cartas.html',
    courses: ['prog1', 'eda']
  },
  {
    id: 'abb-listas',
    title: 'Árbol Binario (ABB) y Lista Enlazada',
    subtitle: 'Insertar, pertenencia, eliminar con sucesor, recorridos Pre/In/PostOrden y manejo de struct nodoLista.',
    tag: 'Punteros C/C++',
    levelLabel: 'Prog. 2 · EDA',
    levelTone: 'eda',
    bentoSpan: 'wide',
    previewType: 'bst-tree',
    href: 'pages/algoritmos.html?tab=bst',
    secondaryHref: 'pages/algoritmos.html?tab=list',
    secondaryLabel: 'Ver Lista Enlazada',
    courses: ['eda']
  },
  {
    id: 'tad-cola',
    title: 'Visualizador TAD Cola (FIFO)',
    subtitle: 'Encolar por el fondo y desencolar por el frente con seguimiento del primer y último nodo.',
    tag: 'Frente / Fondo',
    levelLabel: 'Prog. 2 · EDA',
    levelTone: 'eda',
    bentoSpan: 'normal',
    previewType: 'queue-fifo',
    href: 'pages/tad-cola.html',
    courses: ['eda']
  },
  {
    id: 'tad-hashtable',
    title: 'HashTable y Colisiones',
    subtitle: 'Función hash h(x) = |x| % M y resolución de colisiones por encadenamiento en cubetas.',
    tag: 'h(x) = |x| % M',
    levelLabel: 'Prog. 2 · EDA',
    levelTone: 'eda',
    bentoSpan: 'normal',
    previewType: 'hash-table',
    href: 'pages/tad-hashtable.html',
    courses: ['eda']
  },
  {
    id: 'tabla-tads',
    title: 'Tabla Comparativa de TADs y Lista Ordenada',
    subtitle: 'Caso promedio vs peor caso de todos los TADs junto al simulador de lista ordenada.',
    tag: 'Complejidad O()',
    levelLabel: 'Prog. 2 · EDA',
    levelTone: 'eda',
    bentoSpan: 'normal',
    previewType: 'complexity-table',
    href: 'pages/tabla-tad.html',
    secondaryHref: 'pages/tad-lista-ordenada.html',
    secondaryLabel: 'Lista Ordenada',
    courses: ['eda']
  },
  {
    id: 'pseudouy',
    title: 'PseudoUY — Intérprete PSeInt',
    subtitle: 'Escribí y ejecutá pseudocódigo compatible con PSeInt (Algoritmo, Leer, Escribir, Si, Para, Mientras).',
    tag: 'Pseudocódigo en vivo',
    levelLabel: 'Programación 1',
    levelTone: 'prog1',
    bentoSpan: 'normal',
    previewType: 'pseudocode',
    href: 'pages/pseint.html',
    courses: ['prog1']
  },
  {
    id: 'aula-moodle',
    title: 'Aula Virtual (Moodle) + Sandbox JS',
    subtitle: 'Guías teóricas, prácticos tipo parcial, autoevaluaciones corregidas, Sandbox JS y conversor Base 2/10/16.',
    tag: 'Guías · Prácticos · Quiz',
    levelLabel: 'Todos los niveles',
    levelTone: 'all',
    bentoSpan: 'wide',
    previewType: 'moodle-suite',
    href: 'pages/campus.html',
    secondaryHref: 'pages/campus.html?tab=apps',
    secondaryLabel: 'Abrir Sandbox & Conversor',
    courses: ['prog1', 'eda', 'prog_av', 'web', 'sql']
  }
];

/* ==========================================================================
   Configuración centralizada de Menús Dinámicos (para todas las páginas)
   ========================================================================== */

const MENU_CONFIG = {
  publicNav: [
    { id: 'materiales', label: 'Simuladores', href: 'index.html#materiales', page: 'index.html' },
    { id: 'horarios', label: 'Agenda', href: 'index.html#horarios', page: 'index.html' },
    { id: 'precios', label: 'Tarifas', href: 'index.html#precios', page: 'index.html' },
    { id: 'clases', label: 'Institutos', href: 'index.html#clases', page: 'index.html' }
  ],
  sidebarNav: [
    { id: 'overview', label: 'Resumen', icon: '🏠', wsView: 'overview', href: 'index.html#resumen' },
    { id: 'calendar', label: 'Reservar', icon: '📅', wsView: 'calendar', href: 'index.html#horarios' },
    { id: 'classes', label: 'Mis clases', icon: '🎓', wsView: 'classes', href: 'index.html#mis-clases' },
    { id: 'materials', label: 'Materiales', icon: '🧩', wsView: 'materials', href: 'index.html#materiales-ws' },
    { id: 'campus', label: 'Moodle', icon: '📚', href: 'pages/campus.html', page: 'campus.html' },
    { id: 'pseint', label: 'PseudoUY', icon: '⚡', href: 'pages/pseint.html', page: 'pseint.html' },
    { id: 'profile', label: 'Mis Materias', icon: '⚙️', action: 'edit-profile', href: 'index.html#perfil' }
  ]
};

function highlightCode(code) {
  const escaped = String(code)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const tokenRegex = /(\/\/[^\n]*|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(void|int|bool|boolean|struct|typedef|if|else|while|for|return|new|delete|nullptr|NULL|def|elif|in|range|not|and|or|True|False|None|Algoritmo|FinAlgoritmo|SubAlgoritmo|FinSubAlgoritmo|Funcion|FinFuncion|Si|Entonces|Sino|FinSi|Mientras|Hacer|FinMientras|Para|Hasta|Con|Paso|FinPara|Escribir|Leer|Definir|Como|Retornar|Por|Referencia|NULO|Verdadero|Falso|Y|O|NO|trunc)\b|\b(ABB|Nodo|nodoABB|nodoLista|Entero|Real|Caracter|Logico)\b|\b(\d+(?:\.\d+)?)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g;

  return escaped.replace(tokenRegex, (match, cmt, str, kw, type, num, fn) => {
    if (cmt) return `<span class="tok-cmt">${cmt}</span>`;
    if (str) return `<span class="tok-str">${str}</span>`;
    if (kw) return `<span class="tok-kw">${kw}</span>`;
    if (type) return `<span class="tok-type">${type}</span>`;
    if (num) return `<span class="tok-num">${num}</span>`;
    if (fn) return `<span class="tok-fn">${fn}</span>`;
    return match;
  });
}


