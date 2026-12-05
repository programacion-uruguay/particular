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

  let activeTadId = 'lista';
  const simState = {
    lista: [15, 8, 23],
    lista_ord: [8, 15, 23],
    abb: [50, 30, 70, 20, 40],
    hashtable: [[10, 25], [16], [], [8, 23], [14]],
    cola: [101, 102, 103],
    pila: [30, 20, 10] // índice 0 es el tope
  };

  const simTitle = document.getElementById('simTadTitle');
  const simWhen = document.getElementById('simWhenToUse');
  const simCode = document.getElementById('simCodeBlock');
  const simCanvas = document.getElementById('simCanvas');
  const simInput = document.getElementById('simValueInput');
  const simInsertBtn = document.getElementById('simInsertBtn');
  const simRemoveBtn = document.getElementById('simRemoveBtn');
  const simLog = document.getElementById('simLog');

  const TAD_APP_URLS = {
    lista: 'algoritmos.html?tab=list',
    lista_ord: 'tad-lista-ordenada.html',
    abb: 'algoritmos.html?tab=bst',
    hashtable: 'tad-hashtable.html',
    cola: 'tad-cola.html',
    pila: 'tad-pila.html'
  };

  function renderTable() {
    tbody.innerHTML = TAD_SPECS.map(t => `
      <tr class="${t.id === activeTadId ? 'selected-tad' : ''}" data-tad-id="${t.id}">
        <td><strong>${t.name}</strong></td>
        <td class="tad-divider-left"><span class="complexity-pill ${t.avg.insert.cls}">${t.avg.insert.text}</span></td>
        <td><span class="complexity-pill ${t.avg.search.cls}">${t.avg.search.text}</span></td>
        <td><span class="complexity-pill ${t.avg.remove.cls}">${t.avg.remove.text}</span></td>
        <td class="tad-divider-left"><span class="complexity-pill ${t.worst.insert.cls}">${t.worst.insert.text}</span></td>
        <td><span class="complexity-pill ${t.worst.search.cls}">${t.worst.search.text}</span></td>
        <td><span class="complexity-pill ${t.worst.remove.cls}">${t.worst.remove.text}</span></td>
        <td class="tad-divider-left">
          <a href="${TAD_APP_URLS[t.id]}" class="btn btn-primary btn-sm" onclick="event.stopPropagation();">Visualizar →</a>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('tr[data-tad-id]').forEach(row => {
      row.addEventListener('click', () => {
        activeTadId = row.dataset.tadId;
        renderTable();
        renderDetail();
      });
    });
  }

  function renderDetail() {
    const spec = TAD_SPECS.find(t => t.id === activeTadId);
    simTitle.textContent = `${spec.name} (${spec.badge})`;
    simWhen.textContent = spec.whenToUse;
    simCode.innerHTML = typeof highlightCode === 'function' ? highlightCode(spec.code) : spec.code;

    if (activeTadId === 'cola') {
      simInsertBtn.textContent = '+ Encolar';
      simRemoveBtn.textContent = '− Desencolar';
      simInput.style.display = 'inline-block';
    } else if (activeTadId === 'pila') {
      simInsertBtn.textContent = '+ Apilar';
      simRemoveBtn.textContent = '− Desapilar';
      simInput.style.display = 'inline-block';
    } else {
      simInsertBtn.textContent = '+ Insertar';
      simRemoveBtn.textContent = '✕ Eliminar';
      simInput.style.display = 'inline-block';
    }

    renderSimCanvas();
  }

  function renderSimCanvas() {
    if (activeTadId === 'hashtable') {
      const buckets = simState.hashtable;
      simCanvas.innerHTML = `
        <div class="hash-buckets">
          ${buckets.map((chain, idx) => `
            <div class="hash-bucket-row">
              <div class="hash-idx">[${idx}]</div>
              <div class="hash-chain">
                ${chain.length === 0
                  ? `<span class="ll-null">NULL</span>`
                  : chain.map(v => `<span class="ll-node" style="padding: 4px 10px; font-weight: 700;">${v}</span><span class="ll-arrow">→</span>`).join('') + `<span class="ll-null">NULL</span>`}
              </div>
            </div>
          `).join('')}
        </div>
      `;
      return;
    }

    if (activeTadId === 'pila') {
      const stack = simState.pila;
      simCanvas.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px;">
          <span class="ll-head-badge">tope ↓</span>
          ${stack.length === 0
            ? `<span class="ll-null">Pila vacía (NULL)</span>`
            : stack.map(v => `<div class="ll-node" style="width:120px;justify-content:center;padding:8px;font-weight:800;">${v}</div>`).join('')}
        </div>
      `;
      return;
    }

    if (activeTadId === 'cola') {
      const q = simState.cola;
      simCanvas.innerHTML = `
        <div class="ll-canvas" style="min-height: 110px;">
          <span class="ll-head-badge">frente</span>
          <span class="ll-arrow">→</span>
          ${q.map(v => `<div class="ll-node"><div class="ll-data">${v}</div></div><span class="ll-arrow">→</span>`).join('')}
          <span class="ll-null">${q.length ? 'fondo' : 'NULL'}</span>
        </div>
      `;
      return;
    }

    if (activeTadId === 'abb') {
      const sorted = [...simState.abb].sort((a, b) => a - b);
      simCanvas.innerHTML = `
        <div style="padding: 16px 8px;">
          <p style="margin:0 0 10px;font-size:0.86rem;color:var(--text-secondary);">Recorrido InOrden actual (siempre ordenado):</p>
          <div class="chip-group">
            ${sorted.length ? sorted.map(v => `<span class="merge-group-pill merged-group">${v}</span>`).join('') : `<span class="ll-null">ABB vacío</span>`}
          </div>
        </div>
      `;
      return;
    }

    // Lista y Lista Ordenada
    const arr = simState[activeTadId];
    simCanvas.innerHTML = `
      <div class="ll-canvas" style="min-height: 110px;">
        <span class="ll-head-badge">l</span>
        <span class="ll-arrow">→</span>
        ${arr.map(v => `
          <div class="ll-node">
            <div class="ll-data">${v}</div>
            <div class="ll-next">sig</div>
          </div>
          <span class="ll-arrow">→</span>
        `).join('')}
        <span class="ll-null">NULL</span>
      </div>
    `;
  }

  simInsertBtn.addEventListener('click', () => {
    const val = parseInt(simInput.value, 10);
    if (isNaN(val)) return;

    if (activeTadId === 'lista') {
      simState.lista.unshift(val);
      simLog.textContent = `insertarInicio(l, ${val}) en O(1).`;
    } else if (activeTadId === 'lista_ord') {
      simState.lista_ord.push(val);
      simState.lista_ord.sort((a, b) => a - b);
      simLog.textContent = `insertarOrdenado(l, ${val}) mantuvo el orden creciente en O(n).`;
    } else if (activeTadId === 'abb') {
      if (!simState.abb.includes(val)) simState.abb.push(val);
      simLog.textContent = `insertar(abb, ${val}) en O(log n) promedio.`;
    } else if (activeTadId === 'hashtable') {
      const bucket = Math.abs(val) % 5;
      simState.hashtable[bucket].unshift(val);
      simLog.textContent = `h(${val}) = ${val} % 5 = ${bucket} → insertado en cubeta [${bucket}] en O(1).`;
    } else if (activeTadId === 'cola') {
      simState.cola.push(val);
      simLog.textContent = `encolar(c, ${val}) al fondo en O(1).`;
    } else if (activeTadId === 'pila') {
      simState.pila.unshift(val);
      simLog.textContent = `apilar(tope, ${val}) arriba de la pila en O(1).`;
    }
    simInput.value = '';
    renderSimCanvas();
  });

  simRemoveBtn.addEventListener('click', () => {
    if (activeTadId === 'cola') {
      const removed = simState.cola.shift();
      simLog.textContent = removed !== undefined ? `desencolar(c) sacó el ${removed} del frente en O(1).` : 'La cola está vacía.';
      renderSimCanvas();
      return;
    }
    if (activeTadId === 'pila') {
      const removed = simState.pila.shift();
      simLog.textContent = removed !== undefined ? `desapilar(tope) sacó el ${removed} del tope en O(1).` : 'La pila está vacía.';
      renderSimCanvas();
      return;
    }

    const val = parseInt(simInput.value, 10);
    if (isNaN(val)) {
      simLog.textContent = 'Escribe un número para eliminar.';
      return;
    }

    if (activeTadId === 'hashtable') {
      const bucket = Math.abs(val) % 5;
      simState.hashtable[bucket] = simState.hashtable[bucket].filter(x => x !== val);
      simLog.textContent = `Eliminado ${val} de cubeta [${bucket}].`;
    } else {
      simState[activeTadId] = simState[activeTadId].filter(x => x !== val);
      simLog.textContent = `eliminar(${val}) ejecutado.`;
    }
    simInput.value = '';
    renderSimCanvas();
  });

  renderTable();
  renderDetail();
});
