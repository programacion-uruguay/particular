import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  MINI_APPS_CATALOGO,
  buscarMiniAppPorSlug,
  combinarCatalogoConRecursosDB,
  construirUrlIframeMiniApp,
  obtenerRelacionadas,
  slugDesdeRutaMiniApp,
} from "../../src/lib/mini-apps";

describe("Catálogo de mini-apps interactivas", () => {
  it("tiene las 11 mini-apps con slugs únicos y archivos existentes en public/apps", () => {
    expect(MINI_APPS_CATALOGO).toHaveLength(11);

    const slugs = new Set(MINI_APPS_CATALOGO.map((a) => a.slug));
    expect(slugs.size).toBe(11);

    for (const app of MINI_APPS_CATALOGO) {
      const fullPath = path.join(process.cwd(), "public", app.ruta);
      expect(existsSync(fullPath), `Falta archivo ${fullPath}`).toBe(true);
    }
  });

  it("extrae slugs válidos y rechaza rutas inseguras o desconocidas", () => {
    expect(slugDesdeRutaMiniApp("/apps/algoritmos/index.html")).toBe("algoritmos");
    expect(slugDesdeRutaMiniApp("/apps/tad-pila/index.html")).toBe("tad-pila");
    expect(slugDesdeRutaMiniApp("/apps/../secret/index.html")).toBeNull();
    expect(slugDesdeRutaMiniApp("https://evil.example/apps/algoritmos/index.html")).toBeNull();
    expect(slugDesdeRutaMiniApp("/apps/inexistente/index.html")).toBeNull();
    expect(slugDesdeRutaMiniApp("/apps/algoritmos/index.html?x=1")).toBeNull();
  });

  it("construye URL del iframe aceptando solo tabs permitidas", () => {
    const algoritmos = buscarMiniAppPorSlug("algoritmos");
    expect(algoritmos).not.toBeNull();
    expect(construirUrlIframeMiniApp(algoritmos!, "list")).toBe(
      "/apps/algoritmos/index.html?tab=list",
    );
    expect(construirUrlIframeMiniApp(algoritmos!, "bst")).toBe(
      "/apps/algoritmos/index.html?tab=bst",
    );
    expect(construirUrlIframeMiniApp(algoritmos!, "invalida")).toBe(
      "/apps/algoritmos/index.html",
    );

    const pila = buscarMiniAppPorSlug("tad-pila");
    expect(pila).not.toBeNull();
    expect(construirUrlIframeMiniApp(pila!, "bst")).toBe(
      "/apps/tad-pila/index.html",
    );
  });

  it("combina recursos de BD preservando fallback al catálogo estático", () => {
    const combinados = combinarCatalogoConRecursosDB([
      {
        id: "uuid-algos",
        titulo: "Visualizador de Algoritmos (BD)",
        descripcion: "Descripción personalizada",
        url_o_ruta: "/apps/algoritmos/index.html",
        categoria: "Algoritmos",
        activo: true,
      },
      {
        id: "uuid-inactiva",
        titulo: "Ignorada",
        descripcion: null,
        url_o_ruta: "/apps/tad-pila/index.html",
        categoria: "Estructuras",
        activo: false,
      },
    ]);

    const algo = combinados.find((a) => a.slug === "algoritmos");
    const pila = combinados.find((a) => a.slug === "tad-pila");

    expect(algo?.recursoId).toBe("uuid-algos");
    expect(algo?.titulo).toBe("Visualizador de Algoritmos (BD)");
    expect(pila?.recursoId).toBeNull();
    expect(pila?.titulo).toBe("TAD Pila (LIFO)");
  });

  it("resuelve mini-apps relacionadas existentes", () => {
    const tabla = buscarMiniAppPorSlug("tabla-tad");
    expect(tabla).not.toBeNull();
    const relacionadas = obtenerRelacionadas(tabla!);
    expect(relacionadas.length).toBeGreaterThan(0);
    expect(relacionadas.map((r) => r.slug)).toContain("tad-pila");
  });
});
