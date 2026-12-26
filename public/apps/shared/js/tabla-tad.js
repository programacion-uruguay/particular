/**
 * tabla-tad.js — Tabla comparativa interactiva y mini-simulador de TADs
 * Lista, Lista Ordenada, ABB, HashTable, Cola (FIFO) y Pila (LIFO).
 */

const TAD_SPECS = [
  {
    id: 'lista',
    name: 'Lista Enlazada',
    badge: 'Secuencial',
    avg: {
      insert: { text: 'O(1) ini / O(n) fin', cls: 'c-fast' },
      search: { text: 'O(n)', cls: 'c-linear' },
      remove: { text: 'O(n)', cls: 'c-linear' }
    },
    worst: {
      insert: { text: 'O(1) ini / O(n) fin', cls: 'c-linear' },
      search: { text: 'O(n)', cls: 'c-bad' },
      remove: { text: 'O(n)', cls: 'c-bad' }
    },
    order: 'Por inserción',
    whenToUse: 'Cuando necesitas tamaño dinámico e inserciones rápidas al principio sin importar el orden.',
    code: `struct nodoLista {\n  int dato;\n  struct nodoLista *siguiente;\n};\ntypedef struct nodoLista* Nodo;\n\nvoid insertarInicio(Nodo &l, int x) {\n  Nodo nuevo = new nodoLista{x, l};\n  l = nuevo;\n}`
  },
  {
    id: 'lista_ord',
    name: 'Lista Ordenada',
    badge: 'Ordenada',
    avg: {
      insert: { text: 'O(n)', cls: 'c-linear' },
      search: { text: 'O(n)', cls: 'c-linear' },
      remove: { text: 'O(n)', cls: 'c-linear' }
    },
    worst: {
      insert: { text: 'O(n)', cls: 'c-bad' },
      search: { text: 'O(n)', cls: 'c-bad' },
      remove: { text: 'O(n)', cls: 'c-bad' }
    },
    order: 'Creciente siempre',
    whenToUse: 'Cuando la colección es pequeña y necesitas recorrerla siempre ordenada sin usar árboles.',
    code: `void insertarOrdenado(Nodo &l, int x) {\n  if (l == NULL || x < l->dato) {\n    l = new nodoLista{x, l};\n  } else {\n    insertarOrdenado(l->siguiente, x);\n  }\n}`
  },
  {
    id: 'abb',
    name: 'ABB',
    badge: 'Jerárquico',
    avg: {
      insert: { text: 'O(log n)', cls: 'c-log' },
      search: { text: 'O(log n)', cls: 'c-log' },
      remove: { text: 'O(log n)', cls: 'c-log' }
    },
    worst: {
      insert: { text: 'O(n)', cls: 'c-bad' },
      search: { text: 'O(n)', cls: 'c-bad' },
      remove: { text: 'O(n)', cls: 'c-bad' }
    },
    order: 'InOrden creciente',
    whenToUse: 'Búsquedas rápidas, mínimo/máximo y recorrido ordenado; en peor caso (desbalanceado) degenera a O(n).',
    code: `struct nodoABB {\n  int dato;\n  struct nodoABB *izq, *der;\n};\ntypedef struct nodoABB* ABB;\n\nvoid insertar(ABB &a, int x) {\n  if (a == NULL) a = new nodoABB{x, NULL, NULL};\n  else if (x < a->dato) insertar(a->izq, x);\n  else if (x > a->dato) insertar(a->der, x);\n}`
  },
  {
    id: 'hashtable',
    name: 'HashTable',
    badge: 'Acceso Directo',
    avg: {
      insert: { text: 'O(1)', cls: 'c-fast' },
      search: { text: 'O(1)', cls: 'c-fast' },
      remove: { text: 'O(1)', cls: 'c-fast' }
    },
    worst: {
      insert: { text: 'O(n)', cls: 'c-bad' },
      search: { text: 'O(n)', cls: 'c-bad' },
      remove: { text: 'O(n)', cls: 'c-bad' }
    },
    order: 'Sin orden',
    whenToUse: 'Ideal para diccionarios y búsquedas instantáneas por clave en O(1) promedio (colisiones extremas → O(n)).',
    code: `// Hash abierto con listas en cada cubeta\nint h(int clave, int M) {\n  return abs(clave) % M;\n}\n\nvoid insertarHash(Nodo tabla[], int M, int x) {\n  int pos = h(x, M);\n  insertarInicio(tabla[pos], x);\n}`
  },
  {
    id: 'cola',
    name: 'Cola (Queue)',
    badge: 'FIFO',
    avg: {
      insert: { text: 'O(1)', cls: 'c-fast' },
      search: { text: 'O(n) / N/A', cls: 'c-linear' },
      remove: { text: 'O(1)', cls: 'c-fast' }
    },
    worst: {
      insert: { text: 'O(1)', cls: 'c-fast' },
      search: { text: 'O(n) / N/A', cls: 'c-bad' },
      remove: { text: 'O(1)', cls: 'c-fast' }
    },
    order: 'Primero entra, primero sale',
    whenToUse: 'Turnos de atención, buffers de impresión, recorrido por niveles (BFS) en árboles/grafos.',
    code: `struct nodoCola {\n  int dato;\n  nodoCola *sig;\n};\n// Con punteros frente y fondo:\nvoid encolar(Cola &c, int x) {\n  nodoCola* nuevo = new nodoCola{x, NULL};\n  if (c.fondo) c.fondo->sig = nuevo;\n  else c.frente = nuevo;\n  c.fondo = nuevo;\n}`
  },
  {
    id: 'pila',
    name: 'Pila (Stack)',
    badge: 'LIFO',
    avg: {
      insert: { text: 'O(1)', cls: 'c-fast' },
      search: { text: 'O(n) / N/A', cls: 'c-linear' },
      remove: { text: 'O(1)', cls: 'c-fast' }
    },
    worst: {
      insert: { text: 'O(1)', cls: 'c-fast' },
      search: { text: 'O(n) / N/A', cls: 'c-bad' },
      remove: { text: 'O(1)', cls: 'c-fast' }
    },
    order: 'Último entra, primero sale',
    whenToUse: 'Deshacer (Ctrl+Z), balanceo de paréntesis, pila de llamadas recursivas y DFS.',
    code: `void apilar(Nodo &tope, int x) {\n  tope = new nodoLista{x, tope};\n}\n\nvoid desapilar(Nodo &tope) {\n  if (tope == NULL) return;\n  Nodo aux = tope;\n  tope = tope->siguiente;\n  delete aux;\n}`
  }
];

document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.getElementById('tadTableBody');
  if (!tbody) return;

  const TAD_APP_URLS = {
    lista: '../algoritmos/index.html?tab=list',
    lista_ord: '../tad-lista-ordenada/index.html',
    abb: '../algoritmos/index.html?tab=bst',
    hashtable: '../tad-hashtable/index.html',
    cola: '../tad-cola/index.html',
    pila: '../tad-pila/index.html'
  };

  tbody.innerHTML = TAD_SPECS.map(t => `
    <tr data-tad-id="${t.id}">
      <td><strong>${t.name}</strong></td>
      <td class="tad-divider-left"><span class="complexity-pill ${t.avg.insert.cls}">${t.avg.insert.text}</span></td>
      <td><span class="complexity-pill ${t.avg.search.cls}">${t.avg.search.text}</span></td>
      <td><span class="complexity-pill ${t.avg.remove.cls}">${t.avg.remove.text}</span></td>
      <td class="tad-divider-left"><span class="complexity-pill ${t.worst.insert.cls}">${t.worst.insert.text}</span></td>
      <td><span class="complexity-pill ${t.worst.search.cls}">${t.worst.search.text}</span></td>
      <td><span class="complexity-pill ${t.worst.remove.cls}">${t.worst.remove.text}</span></td>
      <td class="tad-divider-left">
        <a href="${TAD_APP_URLS[t.id]}" class="btn btn-primary btn-sm">Visualizar →</a>
      </td>
    </tr>
  `).join('');
});
