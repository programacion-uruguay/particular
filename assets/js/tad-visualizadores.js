/**
 * tad-visualizadores.js — Visualizadores dedicados para:
 * Lista Ordenada, HashTable, Cola (FIFO) y Pila (LIFO)
 */

document.addEventListener('DOMContentLoaded', () => {
  initListaOrdenada();
  initHashTable();
  initCola();
  initPila();
});

function tadSleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function appendTadLog(logEl, msg, clear = false) {
  if (!logEl) return;
  if (clear) logEl.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'step-log-line';
  div.textContent = msg;
  logEl.appendChild(div);
  logEl.scrollTop = logEl.scrollHeight;
}

function setHighlightedCode(el, code) {
  if (!el) return;
  el.innerHTML = typeof highlightCode === 'function' ? highlightCode(code) : code;
}

/* ==========================================================================
   1. LISTA ORDENADA
   ========================================================================== */

function initListaOrdenada() {
  const canvas = document.getElementById('loCanvas');
  if (!canvas) return;

  let items = [8, 15, 23, 40];
  let busy = false;

  const valInput = document.getElementById('loValueInput');
  const lenTag = document.getElementById('loLengthTag');
  const logEl = document.getElementById('loLog');
  const codeEl = document.getElementById('loCodeBlock');

  const CODES = {
    insert: `struct nodoLista {\n  int dato;\n  struct nodoLista *siguiente;\n};\ntypedef struct nodoLista* Nodo;\n\nvoid insertarOrdenado(Nodo &l, int x) {\n  if (l == NULL || x < l->dato) {\n    l = new nodoLista{x, l};\n  } else {\n    insertarOrdenado(l->siguiente, x);\n  }\n}`,
    search: `bool pertenece(Nodo l, int x) {\n  while (l != NULL && l->dato <= x) {\n    if (l->dato == x) return true;\n    l = l->siguiente;\n  }\n  return false;\n}`,
    remove: `void eliminar(Nodo &l, int x) {\n  if (l == NULL || l->dato > x) return;\n  if (l->dato == x) {\n    Nodo aux = l; l = l->siguiente; delete aux;\n  } else {\n    eliminar(l->siguiente, x);\n  }\n}`
  };

  setHighlightedCode(codeEl, CODES.insert);

  function render(highlightIdx = -1, cls = '') {
    lenTag.textContent = `Largo: ${items.length}`;
    let html = `<span class="ll-head-badge">l</span><span class="ll-arrow">→</span>`;
    items.forEach((v, idx) => {
      const state = idx === highlightIdx ? ` ${cls}` : '';
      html += `
        <div class="ll-node-wrap">
          <div class="ll-node${state}">
            <div class="ll-data">${v}</div>
            <div class="ll-next">sig</div>
          </div>
          <span class="ll-arrow">→</span>
        </div>
      `;
    });
    html += `<span class="ll-null">NULL</span>`;
    canvas.innerHTML = html;
  }

  document.getElementById('loInsertBtn').addEventListener('click', async () => {
    if (busy) return;
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    busy = true;
    setHighlightedCode(codeEl, CODES.insert);
    appendTadLog(logEl, `Buscando posición ordenada para ${val}...`, true);

    let pos = 0;
    while (pos < items.length && items[pos] <= val) {
      render(pos, 'visiting');
      appendTadLog(logEl, `${items[pos]} <= ${val} → avanzamos a l->siguiente`);
      await tadSleep(360);
      pos++;
    }
    items.splice(pos, 0, val);
    appendTadLog(logEl, `Insertamos ${val} en la posición ${pos} manteniendo el orden.`);
    render(pos, 'inserted');
    valInput.value = '';
    busy = false;
  });

  document.getElementById('loSearchBtn').addEventListener('click', async () => {
    if (busy) return;
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    busy = true;
    setHighlightedCode(codeEl, CODES.search);
    appendTadLog(logEl, `Buscando ${val} (aprovechando el orden)...`, true);

    for (let i = 0; i < items.length; i++) {
      render(i, 'visiting');
      await tadSleep(360);
      if (items[i] === val) {
        render(i, 'found');
        appendTadLog(`¡Encontrado! ${items[i]} == ${val}.`);
        busy = false;
        return;
      }
      if (items[i] > val) {
        appendTadLog(`${items[i]} > ${val} → cortamos búsqueda antes de tiempo (no está).`);
        render();
        busy = false;
        return;
      }
      appendTadLog(`${items[i]} < ${val} → seguimos avanzando.`);
    }
    appendTadLog(`Llegamos a NULL → ${val} no está en la lista.`);
    render();
    busy = false;
  });

  document.getElementById('loDeleteBtn').addEventListener('click', async () => {
    if (busy) return;
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    busy = true;
    setHighlightedCode(codeEl, CODES.remove);
    appendTadLog(logEl, `Buscando ${val} para eliminar...`, true);

    const idx = items.indexOf(val);
    if (idx === -1) {
      appendTadLog(`${val} no está en la lista.`);
      busy = false;
      return;
    }
    for (let i = 0; i <= idx; i++) {
      render(i, 'visiting');
      await tadSleep(300);
    }
    items.splice(idx, 1);
    appendTadLog(`Eliminado ${val} manteniendo el orden creciente.`);
    render();
    valInput.value = '';
    busy = false;
  });

  document.getElementById('loClearBtn').addEventListener('click', () => {
    if (busy) return;
    items = [];
    appendTadLog(logEl, 'Lista Ordenada vaciada (l = NULL).', true);
    render();
  });

  render();
}

/* ==========================================================================
   2. HASHTABLE (TABLA HASH ABIERTA)
   ========================================================================== */

function initHashTable() {
  const canvas = document.getElementById('htCanvas');
  if (!canvas) return;

  let M = 5;
  let buckets = Array.from({ length: M }, () => []);
  [10, 25, 16, 8, 23, 14].forEach(v => buckets[Math.abs(v) % M].unshift(v));

  const valInput = document.getElementById('htValueInput');
  const sizeSelect = document.getElementById('htSizeSelect');
  const statsTag = document.getElementById('htStatsTag');
  const logEl = document.getElementById('htLog');
  const codeEl = document.getElementById('htCodeBlock');

  const CODES = {
    insert: `int h(int clave, int M) {\n  return abs(clave) % M;\n}\n\nvoid insertarHash(Nodo tabla[], int M, int x) {\n  int pos = h(x, M);\n  insertarInicio(tabla[pos], x);\n}`,
    search: `bool perteneceHash(Nodo tabla[], int M, int x) {\n  int pos = h(x, M);\n  return pertenece(tabla[pos], x);\n}`,
    remove: `void eliminarHash(Nodo tabla[], int M, int x) {\n  int pos = h(x, M);\n  eliminar(tabla[pos], x);\n}`
  };

  setHighlightedCode(codeEl, CODES.insert);

  function render(activeBucket = -1, highlightVal = null, stateCls = '') {
    const total = buckets.reduce((acc, b) => acc + b.length, 0);
    statsTag.textContent = `M = ${M} cubetas · ${total} elementos`;
    canvas.innerHTML = `<div class="hash-buckets">` + buckets.map((chain, idx) => {
      const rowStyle = idx === activeBucket ? 'background: var(--accent-primary-soft); border-radius: 10px; padding: 4px 8px;' : 'padding: 4px 8px;';
      return `
        <div class="hash-bucket-row" style="${rowStyle}">
          <div class="hash-idx">[${idx}]</div>
          <div class="hash-chain">
            ${chain.length === 0
              ? `<span class="ll-null">NULL</span>`
              : chain.map(v => {
                  const cls = (idx === activeBucket && v === highlightVal) ? ` ${stateCls}` : '';
                  return `<div class="ll-node${cls}"><div class="ll-data" style="padding: 6px 10px;">${v}</div><div class="ll-next" style="padding: 6px 8px;">sig</div></div><span class="ll-arrow">→</span>`;
                }).join('') + `<span class="ll-null">NULL</span>`}
          </div>
        </div>
      `;
    }).join('') + `</div>`;
  }

  document.getElementById('htInsertBtn').addEventListener('click', async () => {
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    setHighlightedCode(codeEl, CODES.insert);
    const pos = Math.abs(val) % M;
    appendTadLog(logEl, `Calculamos hash: h(${val}) = |${val}| % ${M} = ${pos}`, true);
    render(pos);
    await tadSleep(380);
    const hadCollision = buckets[pos].length > 0;
    buckets[pos].unshift(val);
    appendTadLog(logEl, hadCollision
      ? `Colisión en cubeta [${pos}] → encadenamos ${val} al inicio de la lista.`
      : `Cubeta [${pos}] libre → insertamos ${val} en O(1).`);
    render(pos, val, 'inserted');
    valInput.value = '';
  });

  document.getElementById('htSearchBtn').addEventListener('click', async () => {
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    setHighlightedCode(codeEl, CODES.search);
    const pos = Math.abs(val) % M;
    appendTadLog(logEl, `h(${val}) = ${pos} → buscamos directo en cubeta [${pos}]`, true);
    render(pos);
    await tadSleep(380);
    const found = buckets[pos].includes(val);
    render(pos, found ? val : null, found ? 'found' : '');
    appendTadLog(logEl, found ? `¡Encontrado! ${val} está en tabla[${pos}].` : `${val} no está en tabla[${pos}].`);
  });

  document.getElementById('htDeleteBtn').addEventListener('click', () => {
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    setHighlightedCode(codeEl, CODES.remove);
    const pos = Math.abs(val) % M;
    buckets[pos] = buckets[pos].filter(x => x !== val);
    appendTadLog(logEl, `h(${val}) = ${pos} → eliminado ${val} de cubeta [${pos}].`, true);
    render(pos);
    valInput.value = '';
  });

  sizeSelect.addEventListener('change', () => {
    const allVals = buckets.flat();
    M = Number(sizeSelect.value);
    buckets = Array.from({ length: M }, () => []);
    allVals.forEach(v => buckets[Math.abs(v) % M].unshift(v));
    appendTadLog(logEl, `Tabla redimensionada a M = ${M} y elementos re-hasheados.`, true);
    render();
  });

  document.getElementById('htClearBtn').addEventListener('click', () => {
    buckets = Array.from({ length: M }, () => []);
    appendTadLog(logEl, 'HashTable vaciada.', true);
    render();
  });

  render();
}

/* ==========================================================================
   3. COLA (QUEUE · FIFO)
   ========================================================================== */

function initCola() {
  const canvas = document.getElementById('colaCanvas');
  if (!canvas) return;

  let queue = [101, 102, 103];
  const valInput = document.getElementById('colaValueInput');
  const lenTag = document.getElementById('colaLengthTag');
  const logEl = document.getElementById('colaLog');
  const codeEl = document.getElementById('colaCodeBlock');

  const CODES = {
    enqueue: `struct nodoCola {\n  int dato;\n  nodoCola *sig;\n};\n\nvoid encolar(Cola &c, int x) {\n  nodoCola* nuevo = new nodoCola{x, NULL};\n  if (c.fondo != NULL) c.fondo->sig = nuevo;\n  else c.frente = nuevo;\n  c.fondo = nuevo;\n}`,
    dequeue: `void desencolar(Cola &c) {\n  if (c.frente == NULL) return;\n  nodoCola* aux = c.frente;\n  c.frente = c.frente->sig;\n  if (c.frente == NULL) c.fondo = NULL;\n  delete aux;\n}`
  };

  setHighlightedCode(codeEl, CODES.enqueue);

  function render(highlightIdx = -1, cls = '') {
    lenTag.textContent = `En cola: ${queue.length}`;
    if (queue.length === 0) {
      canvas.innerHTML = `<div class="ll-canvas"><span class="ll-head-badge">frente = NULL</span><span class="ll-null">fondo = NULL</span></div>`;
      return;
    }
    let html = `<div class="ll-canvas"><span class="ll-head-badge">frente</span><span class="ll-arrow">→</span>`;
    queue.forEach((v, idx) => {
      const state = idx === highlightIdx ? ` ${cls}` : '';
      html += `
        <div class="ll-node-wrap">
          <div class="ll-node${state}">
            <div class="ll-data">${v}</div>
            <div class="ll-next">sig</div>
          </div>
          <span class="ll-arrow">→</span>
        </div>
      `;
    });
    html += `<span class="ll-head-badge" style="background:var(--accent-teal-soft);color:var(--accent-teal);border-color:rgba(15,118,110,0.3);">← fondo</span></div>`;
    canvas.innerHTML = html;
  }

  document.getElementById('colaEnqueueBtn').addEventListener('click', () => {
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    setHighlightedCode(codeEl, CODES.enqueue);
    queue.push(val);
    appendTadLog(logEl, `encolar(c, ${val}) → entra al fondo en O(1).`, true);
    render(queue.length - 1, 'inserted');
    valInput.value = '';
  });

  document.getElementById('colaDequeueBtn').addEventListener('click', async () => {
    setHighlightedCode(codeEl, CODES.dequeue);
    if (queue.length === 0) {
      appendTadLog(logEl, 'Cola vacía (c.frente == NULL).', true);
      return;
    }
    render(0, 'visiting');
    await tadSleep(300);
    const out = queue.shift();
    appendTadLog(logEl, `desencolar(c) → salió ${out} desde el frente (FIFO) en O(1).`, true);
    render();
  });

  document.getElementById('colaClearBtn').addEventListener('click', () => {
    queue = [];
    appendTadLog(logEl, 'Cola vaciada.', true);
    render();
  });

  render();
}

/* ==========================================================================
   4. PILA (STACK · LIFO)
   ========================================================================== */

function initPila() {
  const canvas = document.getElementById('pilaCanvas');
  if (!canvas) return;

  let stack = [30, 20, 10]; // índice 0 es el tope
  const valInput = document.getElementById('pilaValueInput');
  const lenTag = document.getElementById('pilaLengthTag');
  const logEl = document.getElementById('pilaLog');
  const codeEl = document.getElementById('pilaCodeBlock');

  const CODES = {
    push: `struct nodoLista {\n  int dato;\n  struct nodoLista *siguiente;\n};\ntypedef struct nodoLista* Nodo;\n\nvoid apilar(Nodo &tope, int x) {\n  tope = new nodoLista{x, tope};\n}`,
    pop: `void desapilar(Nodo &tope) {\n  if (tope == NULL) return;\n  Nodo aux = tope;\n  tope = tope->siguiente;\n  delete aux;\n}`
  };

  setHighlightedCode(codeEl, CODES.push);

  function render(highlightTop = '') {
    lenTag.textContent = `Altura: ${stack.length}`;
    if (stack.length === 0) {
      canvas.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;padding:24px;"><span class="ll-null">tope = NULL (Pila vacía)</span></div>`;
      return;
    }
    canvas.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:18px;">
        <span class="ll-head-badge">tope ↓</span>
        ${stack.map((v, idx) => {
          const cls = idx === 0 && highlightTop ? ` ${highlightTop}` : '';
          return `
            <div class="ll-node${cls}" style="width: 150px; justify-content: space-between;">
              <div class="ll-data" style="flex:1;text-align:center;">${v}</div>
              <div class="ll-next">sig</div>
            </div>
          `;
        }).join('')}
        <span class="ll-null">NULL (base)</span>
      </div>
    `;
  }

  document.getElementById('pilaPushBtn').addEventListener('click', () => {
    const val = parseInt(valInput.value, 10);
    if (isNaN(val)) return;
    setHighlightedCode(codeEl, CODES.push);
    stack.unshift(val);
    appendTadLog(logEl, `apilar(tope, ${val}) → nuevo tope en O(1).`, true);
    render('inserted');
    valInput.value = '';
  });

  document.getElementById('pilaPopBtn').addEventListener('click', async () => {
    setHighlightedCode(codeEl, CODES.pop);
    if (stack.length === 0) {
      appendTadLog(logEl, 'Pila vacía (tope == NULL).', true);
      return;
    }
    render('visiting');
    await tadSleep(300);
    const out = stack.shift();
    appendTadLog(logEl, `desapilar(tope) → salió ${out} del tope (LIFO) en O(1).`, true);
    render();
  });

  document.getElementById('pilaClearBtn').addEventListener('click', () => {
    stack = [];
    appendTadLog(logEl, 'Pila vaciada (tope = NULL).', true);
    render();
  });

  render();
}
