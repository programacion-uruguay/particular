export type CategoriaMiniApp =
  | "Algoritmos"
  | "Estructuras"
  | "Programación"
  | "Herramientas";

export interface MiniAppDefinicion {
  slug: string;
  titulo: string;
  descripcion: string;
  categoria: CategoriaMiniApp;
  ruta: `/apps/${string}/index.html`;
  etiqueta: string;
  destacado?: boolean;
  tabsPermitidas?: readonly string[];
  relacionadas?: readonly string[];
}

export interface RecursoAppDB {
  id: string;
  titulo: string;
  descripcion: string | null;
  url_o_ruta: string;
  categoria: string | null;
  activo?: boolean;
}

export interface MiniAppItem extends MiniAppDefinicion {
  recursoId: string | null;
}

export const CATEGORIAS_MINI_APPS: readonly CategoriaMiniApp[] = [
  "Algoritmos",
  "Estructuras",
  "Programación",
  "Herramientas",
];

export const MINI_APPS_CATALOGO: readonly MiniAppDefinicion[] = [
  {
    slug: "algoritmos",
    titulo: "Visualizador de Algoritmos",
    descripcion:
      "Árbol Binario de Búsqueda (ABB), Lista Enlazada, Ordenamiento y Búsqueda Binaria interactivos.",
    categoria: "Algoritmos",
    ruta: "/apps/algoritmos/index.html",
    etiqueta: "ABB · Lista · Sort",
    destacado: true,
    tabsPermitidas: ["bst", "list", "sort", "bsearch"],
    relacionadas: ["tabla-tad", "ordenamiento-cartas", "busqueda-binaria-cartas"],
  },
  {
    slug: "ordenamiento-cartas",
    titulo: "Ordenamiento con Cartas Españolas",
    descripcion:
      "Burbuja, Selección, Inserción, QuickSort y Merge Sort paso a paso con debugger en vivo.",
    categoria: "Algoritmos",
    ruta: "/apps/ordenamiento-cartas/index.html",
    etiqueta: "5 algoritmos · Debugger",
    destacado: true,
    relacionadas: ["busqueda-binaria-cartas", "algoritmos", "sandbox-js"],
  },
  {
    slug: "busqueda-binaria-cartas",
    titulo: "Búsqueda Binaria con Cartas",
    descripcion:
      "Visualizá los punteros IZQ, MEDIO y DER en O(log n) con debugger flotante.",
    categoria: "Algoritmos",
    ruta: "/apps/busqueda-binaria-cartas/index.html",
    etiqueta: "O(log n) · Visual",
    destacado: true,
    relacionadas: ["ordenamiento-cartas", "algoritmos", "sandbox-js"],
  },
  {
    slug: "pseint",
    titulo: "PseudoUY (PSeInt Online)",
    descripcion:
      "Editor y ejecutor de pseudocódigo en español compatible con PSeInt y traducción a JS.",
    categoria: "Programación",
    ruta: "/apps/pseint/index.html",
    etiqueta: "IDE en español",
    destacado: true,
    relacionadas: ["sandbox-js", "conversor-numerico", "algoritmos"],
  },
  {
    slug: "tabla-tad",
    titulo: "Tabla Comparativa de TADs",
    descripcion:
      "Compará caso promedio y peor caso de Lista, Lista Ordenada, ABB, HashTable, Cola y Pila.",
    categoria: "Estructuras",
    ruta: "/apps/tabla-tad/index.html",
    etiqueta: "Big-O · Comparativa",
    destacado: true,
    relacionadas: ["tad-pila", "tad-cola", "tad-lista-ordenada", "tad-hashtable"],
  },
  {
    slug: "tad-pila",
    titulo: "TAD Pila (LIFO)",
    descripcion:
      "Simulador visual de apilar, desapilar y puntero tope en O(1) con código C/C++.",
    categoria: "Estructuras",
    ruta: "/apps/tad-pila/index.html",
    etiqueta: "LIFO · O(1)",
    destacado: true,
    relacionadas: ["tad-cola", "tabla-tad", "tad-lista-ordenada"],
  },
  {
    slug: "tad-cola",
    titulo: "TAD Cola (FIFO)",
    descripcion:
      "Simulador de encolar por fondo y desencolar por frente con punteros en O(1).",
    categoria: "Estructuras",
    ruta: "/apps/tad-cola/index.html",
    etiqueta: "FIFO · O(1)",
    relacionadas: ["tad-pila", "tabla-tad", "tad-lista-ordenada"],
  },
  {
    slug: "tad-lista-ordenada",
    titulo: "TAD Lista Ordenada",
    descripcion:
      "Inserción, búsqueda y eliminación manteniendo siempre el orden creciente.",
    categoria: "Estructuras",
    ruta: "/apps/tad-lista-ordenada/index.html",
    etiqueta: "Orden creciente",
    relacionadas: ["tabla-tad", "algoritmos", "tad-hashtable"],
  },
  {
    slug: "tad-hashtable",
    titulo: "TAD HashTable (Cubetas)",
    descripcion:
      "Hash abierto con cubetas, función h(x) = |x| % M y manejo visual de colisiones.",
    categoria: "Estructuras",
    ruta: "/apps/tad-hashtable/index.html",
    etiqueta: "Hash · O(1) prom.",
    relacionadas: ["tabla-tad", "tad-lista-ordenada", "algoritmos"],
  },
  {
    slug: "sandbox-js",
    titulo: "Sandbox de Algoritmos (JS)",
    descripcion:
      "Editor y consola JavaScript con ejemplos listos de búsqueda binaria, factorial y burbuja.",
    categoria: "Programación",
    ruta: "/apps/sandbox-js/index.html",
    etiqueta: "JS en vivo",
    relacionadas: ["pseint", "algoritmos", "ordenamiento-cartas"],
  },
  {
    slug: "conversor-numerico",
    titulo: "Conversor Numérico",
    descripcion:
      "Convertí en tiempo real entre Decimal (base 10), Binario (base 2) y Hexadecimal (base 16).",
    categoria: "Herramientas",
    ruta: "/apps/conversor-numerico/index.html",
    etiqueta: "Base 2 / 10 / 16",
    relacionadas: ["pseint", "sandbox-js", "tad-hashtable"],
  },
];

const MINI_APP_ROUTE_REGEX = /^\/apps\/([a-z0-9-]+)\/index\.html$/;

export function buscarMiniAppPorSlug(slug: string): MiniAppDefinicion | null {
  return MINI_APPS_CATALOGO.find((app) => app.slug === slug) ?? null;
}

export function slugDesdeRutaMiniApp(urlORuta: string): string | null {
  const match = urlORuta.trim().match(MINI_APP_ROUTE_REGEX);
  if (!match) return null;
  const slug = match[1];
  return buscarMiniAppPorSlug(slug) ? slug : null;
}

export function construirUrlIframeMiniApp(
  app: MiniAppDefinicion,
  tab?: string | null,
): string {
  if (!tab || !app.tabsPermitidas || !app.tabsPermitidas.includes(tab)) {
    return app.ruta;
  }
  return `${app.ruta}?tab=${encodeURIComponent(tab)}`;
}

export function combinarCatalogoConRecursosDB(
  recursosDb: readonly RecursoAppDB[],
): MiniAppItem[] {
  const porSlug = new Map<string, RecursoAppDB>();
  for (const r of recursosDb) {
    if (r.activo === false) continue;
    const slug = slugDesdeRutaMiniApp(r.url_o_ruta);
    if (slug) {
      porSlug.set(slug, r);
    }
  }

  return MINI_APPS_CATALOGO.map((app) => {
    const dbRow = porSlug.get(app.slug);
    const catValida = CATEGORIAS_MINI_APPS.find((c) => c === dbRow?.categoria);
    return {
      ...app,
      titulo: dbRow?.titulo?.trim() || app.titulo,
      descripcion: dbRow?.descripcion?.trim() || app.descripcion,
      categoria: catValida ?? app.categoria,
      recursoId: dbRow?.id ?? null,
    };
  });
}

export function obtenerRelacionadas(app: MiniAppDefinicion): MiniAppDefinicion[] {
  if (!app.relacionadas?.length) return [];
  return app.relacionadas
    .map((slug) => buscarMiniAppPorSlug(slug))
    .filter((item): item is MiniAppDefinicion => item !== null);
}
