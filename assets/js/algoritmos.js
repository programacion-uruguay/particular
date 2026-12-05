/**
 * algoritmos.js — Visualizadores interactivos (ABB, Ordenamiento, Búsqueda Binaria)
 * 100% estático, compatible con GitHub Pages.
 */

document.addEventListener('DOMContentLoaded', () => {
  initAlgoTabs();
  initBST();
  initSorting();
  initBinarySearch();
});

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function initAlgoTabs() {
  const tabs = document.querySelectorAll('[data-algo-tab]');
  const panels = document.querySelectorAll('.algo-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.algoTab;
      tabs.forEach(t => t.classList.toggle('active', t.dataset.algoTab === target));
      panels.forEach(p => {
        p.style.display = p.id === `algo-${target}` ? 'block' : 'none';
      });
    });
  });
}

/* ==========================================================================
   1. ÁRBOL BINARIO DE BÚSQUEDA (ABB)
   ========================================================================== */

const BST_CODES = {
  insert: {
    title: 'Código: Insertar(raiz, val)',
    cpp: `Nodo* insertar(Nodo* r, int val) {\n  if (r == nullptr) return new Nodo(val);\n  if (val < r->dato) r->izq = insertar(r->izq, val);\n  else if (val > r->dato) r->der = insertar(r->der, val);\n  return r;\n}`,
    java: `Nodo insertar(Nodo r, int val) {\n  if (r == null) return new Nodo(val);\n  if (val < r.dato) r.izq = insertar(r.izq, val);\n  else if (val > r.dato) r.der = insertar(r.der, val);\n  return r;\n}`,
    python: `def insertar(r, val):\n    if r is None: return Nodo(val)\n    if val < r.dato: r.izq = insertar(r.izq, val)\n    elif val > r.dato: r.der = insertar(r.der, val)\n    return r`,
    pseint: `Funcion r <- Insertar(r, val)\n  Si r = NULO Entonces Retornar NuevoNodo(val) FinSi\n  Si val < r.dato Entonces r.izq <- Insertar(r.izq, val)\n  Sino Si val > r.dato Entonces r.der <- Insertar(r.der, val) FinSi FinSi\n  Retornar r\nFinFuncion`
  },
  search: {
    title: 'Código: Pertenece(raiz, val)',
    cpp: `bool pertenece(Nodo* r, int val) {\n  if (r == nullptr) return false;\n  if (val == r->dato) return true;\n  if (val < r->dato) return pertenece(r->izq, val);\n  return pertenece(r->der, val);\n}`,
    java: `boolean pertenece(Nodo r, int val) {\n  if (r == null) return false;\n  if (val == r.dato) return true;\n  if (val < r.dato) return pertenece(r.izq, val);\n  return pertenece(r.der, val);\n}`,
    python: `def pertenece(r, val):\n    if r is None: return False\n    if val == r.dato: return True\n    if val < r.dato: return pertenece(r.izq, val)\n    return pertenece(r.der, val)`,
    pseint: `Funcion ok <- Pertenece(r, val)\n  Si r = NULO Entonces Retornar Falso FinSi\n  Si val = r.dato Entonces Retornar Verdadero FinSi\n  Si val < r.dato Entonces Retornar Pertenece(r.izq, val) FinSi\n  Retornar Pertenece(r.der, val)\nFinFuncion`
  },
  delete: {
    title: 'Código: Eliminar(raiz, val)',
    cpp: `Nodo* eliminar(Nodo* r, int val) {\n  if (!r) return nullptr;\n  if (val < r->dato) r->izq = eliminar(r->izq, val);\n  else if (val > r->dato) r->der = eliminar(r->der, val);\n  else {\n    if (!r->izq) return r->der;\n    if (!r->der) return r->izq;\n    Nodo* suc = minimo(r->der);\n    r->dato = suc->dato;\n    r->der = eliminar(r->der, suc->dato);\n  }\n  return r;\n}`,
    java: `Nodo eliminar(Nodo r, int val) {\n  if (r == null) return null;\n  if (val < r.dato) r.izq = eliminar(r.izq, val);\n  else if (val > r.dato) r.der = eliminar(r.der, val);\n  else {\n    if (r.izq == null) return r.der;\n    if (r.der == null) return r.izq;\n    Nodo suc = minimo(r.der);\n    r.dato = suc.dato;\n    r.der = eliminar(r.der, suc.dato);\n  }\n  return r;\n}`,
    python: `def eliminar(r, val):\n    if r is None: return None\n    if val < r.dato: r.izq = eliminar(r.izq, val)\n    elif val > r.dato: r.der = eliminar(r.der, val)\n    else:\n        if not r.izq: return r.der\n        if not r.der: return r.izq\n        suc = minimo(r.der)\n        r.dato = suc.dato\n        r.der = eliminar(r.der, suc.dato)\n    return r`,
    pseint: `Funcion r <- Eliminar(r, val)\n  Si r = NULO Entonces Retornar NULO FinSi\n  Si val < r.dato Entonces r.izq <- Eliminar(r.izq, val)\n  Sino Si val > r.dato Entonces r.der <- Eliminar(r.der, val)\n  Sino\n    Si r.izq = NULO Entonces Retornar r.der FinSi\n    Si r.der = NULO Entonces Retornar r.izq FinSi\n    suc <- Minimo(r.der); r.dato <- suc.dato\n    r.der <- Eliminar(r.der, suc.dato)\n  FinSi FinSi\n  Retornar r\nFinFuncion`
  },
  min: {
    title: 'Código: Minimo(raiz)',
    cpp: `int minimo(Nodo* r) {\n  while (r->izq != nullptr) r = r->izq;\n  return r->dato;\n}`,
    java: `int minimo(Nodo r) {\n  while (r.izq != null) r = r.izq;\n  return r.dato;\n}`,
    python: `def minimo(r):\n    while r.izq is not None:\n        r = r.izq\n    return r.dato`,
    pseint: `Funcion m <- Minimo(r)\n  Mientras r.izq <> NULO Hacer r <- r.izq FinMientras\n  Retornar r.dato\nFinFuncion`
  },
  max: {
    title: 'Código: Maximo(raiz)',
    cpp: `int maximo(Nodo* r) {\n  while (r->der != nullptr) r = r->der;\n  return r->dato;\n}`,
    java: `int maximo(Nodo r) {\n  while (r.der != null) r = r.der;\n  return r.dato;\n}`,
    python: `def maximo(r):\n    while r.der is not None:\n        r = r.der\n    return r.dato`,
    pseint: `Funcion m <- Maximo(r)\n  Mientras r.der <> NULO Hacer r <- r.der FinMientras\n  Retornar r.dato\nFinFuncion`
  },
  preorder: {
    title: 'Código: PreOrden (R · I · D)',
    cpp: `void preOrden(Nodo* r) {\n  if (r == nullptr) return;\n  imprimir(r->dato);\n  preOrden(r->izq);\n  preOrden(r->der);\n}`,
    java: `void preOrden(Nodo r) {\n  if (r == null) return;\n  System.out.print(r.dato + " ");\n  preOrden(r.izq);\n  preOrden(r.der);\n}`,
    python: `def pre_orden(r):\n    if r is None: return\n    print(r.dato)\n    pre_orden(r.izq)\n    pre_orden(r.der)`,
    pseint: `SubAlgoritmo PreOrden(r)\n  Si r <> NULO Entonces\n    Escribir r.dato\n    PreOrden(r.izq)\n    PreOrden(r.der)\n  FinSi\nFinSubAlgoritmo`
  },
  inorder: {
    title: 'Código: InOrden (I · R · D)',
    cpp: `void inOrden(Nodo* r) {\n  if (r == nullptr) return;\n  inOrden(r->izq);\n  imprimir(r->dato);\n  inOrden(r->der);\n}`,
    java: `void inOrden(Nodo r) {\n  if (r == null) return;\n  inOrden(r.izq);\n  System.out.print(r.dato + " ");\n  inOrden(r.der);\n}`,
    python: `def in_orden(r):\n    if r is None: return\n    in_orden(r.izq)\n    print(r.dato)\n    in_orden(r.der)`,
    pseint: `SubAlgoritmo InOrden(r)\n  Si r <> NULO Entonces\n    InOrden(r.izq)\n    Escribir r.dato\n    InOrden(r.der)\n  FinSi\nFinSubAlgoritmo`
  },
  postorder: {
    title: 'Código: PostOrden (I · D · R)',
    cpp: `void postOrden(Nodo* r) {\n  if (r == nullptr) return;\n  postOrden(r->izq);\n  postOrden(r->der);\n  imprimir(r->dato);\n}`,
    java: `void postOrden(Nodo r) {\n  if (r == null) return;\n  postOrden(r.izq);\n  postOrden(r.der);\n  System.out.print(r.dato + " ");\n}`,
    python: `def post_orden(r):\n    if r is None: return\n    post_orden(r.izq)\n    post_orden(r.der)\n    print(r.dato)`,
    pseint: `SubAlgoritmo PostOrden(r)\n  Si r <> NULO Entonces\n    PostOrden(r.izq)\n    PostOrden(r.der)\n    Escribir r.dato\n  FinSi\nFinSubAlgoritmo`
  }
};

function initBST() {
  let root = null;
  let busy = false;
  let currentOp = 'insert';

  const svg = document.getElementById('bstSvg');
  const logEl = document.getElementById('bstLog');
  const travOut = document.getElementById('bstTraversalOutput');
  const metricsEl = document.getElementById('bstTadMetrics');
  const valInput = document.getElementById('bstValueInput');
  const langSelect = document.getElementById('bstLangSelect');
  const codeBlock = document.getElementById('bstCodeBlock');
  const codeTitle = document.getElementById('bstCodeTitle');

  function setCodeOp(opKey) {
    currentOp = opKey;
    const tpl = BST_CODES[currentOp] || BST_CODES.insert;
    if (codeTitle) codeTitle.textContent = tpl.title;
    codeBlock.textContent = tpl[langSelect.value] || tpl.cpp;
  }

  setCodeOp('insert');
  langSelect.addEventListener('change', () => setCodeOp(currentOp));

  function clearLog() {
    logEl.innerHTML = '';
  }

  function addLog(msg) {
    const div = document.createElement('div');
    div.className = 'step-log-line';
    div.textContent = msg;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function createNode(val) {
    return { val, left: null, right: null, x: 0, y: 0 };
  }

  function insertSync(node, val) {
    if (!node) return createNode(val);
    if (val < node.val) node.left = insertSync(node.left, val);
    else if (val > node.val) node.right = insertSync(node.right, val);
    return node;
  }

  function deleteSync(node, val) {
    if (!node) return null;
    if (val < node.val) {
      node.left = deleteSync(node.left, val);
    } else if (val > node.val) {
      node.right = deleteSync(node.right, val);
    } else {
      if (!node.left) return node.right;
      if (!node.right) return node.left;
      let succ = node.right;
      while (succ.left) succ = succ.left;
      node.val = succ.val;
      node.right = deleteSync(node.right, succ.val);
    }
    return node;
  }

  function countNodes(n) {
    return n ? 1 + countNodes(n.left) + countNodes(n.right) : 0;
  }

  function countLeaves(n) {
    if (!n) return 0;
    if (!n.left && !n.right) return 1;
    return countLeaves(n.left) + countLeaves(n.right);
  }

  function treeHeight(n) {
    return n ? 1 + Math.max(treeHeight(n.left), treeHeight(n.right)) : 0;
  }

  function getMinVal(n) {
    if (!n) return '-';
    while (n.left) n = n.left;
    return n.val;
  }

  function getMaxVal(n) {
    if (!n) return '-';
    while (n.right) n = n.right;
    return n.val;
  }

  function renderMetrics() {
    if (!metricsEl) return;
    metricsEl.innerHTML = `
      <span class="tag">Nodos: ${countNodes(root)}</span>
      <span class="tag">Hojas: ${countLeaves(root)}</span>
      <span class="tag">Altura: ${treeHeight(root)}</span>
      <span class="tag">Mín: ${getMinVal(root)}</span>
      <span class="tag">Máx: ${getMaxVal(root)}</span>
    `;
  }

  function layoutTree(node, x, y, dx) {
    if (!node) return;
    node.x = x;
    node.y = y;
    layoutTree(node.left, x - dx, y + 66, Math.max(dx * 0.52, 28));
    layoutTree(node.right, x + dx, y + 66, Math.max(dx * 0.52, 28));
  }

  function renderTree(highlightMap = {}) {
    renderMetrics();
    svg.innerHTML = '';
    if (!root) {
      svg.innerHTML = `<text x="360" y="180" text-anchor="middle" fill="#6B7280" font-family="Plus Jakarta Sans, sans-serif" font-size="15">Árbol vacío. Inserta un valor o carga el ejemplo.</text>`;
      return;
    }

    layoutTree(root, 360, 42, 165);

    const edges = [];
    const nodes = [];

    function collect(n) {
      if (!n) return;
      if (n.left) edges.push([n, n.left, 'izq']);
      if (n.right) edges.push([n, n.right, 'der']);
      nodes.push(n);
      collect(n.left);
      collect(n.right);
    }
    collect(root);

    edges.forEach(([a, b, side]) => {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', b.x);
      line.setAttribute('y2', b.y);
      line.setAttribute('class', 'bst-edge');
      svg.appendChild(line);

      const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      lbl.setAttribute('x', (a.x + b.x) / 2 + (side === 'izq' ? -12 : 12));
      lbl.setAttribute('y', (a.y + b.y) / 2 - 2);
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-family', 'JetBrains Mono, monospace');
      lbl.setAttribute('fill', '#9CA3AF');
      lbl.setAttribute('text-anchor', 'middle');
      lbl.textContent = side;
      svg.appendChild(lbl);
    });

    nodes.forEach(n => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.style.cursor = 'pointer';
      g.addEventListener('click', () => {
        valInput.value = String(n.val);
      });

      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', n.x);
      circle.setAttribute('cy', n.y);
      circle.setAttribute('r', 20);
      const stateClass = highlightMap[n.val] ? ` ${highlightMap[n.val]}` : '';
      circle.setAttribute('class', `bst-node-circle${stateClass}`);

      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', n.x);
      text.setAttribute('y', n.y);
      text.setAttribute('class', 'bst-node-text');
      text.textContent = n.val;

      g.appendChild(circle);
      g.appendChild(text);
      svg.appendChild(g);
    });
  }

  function showTraversalPills(type, list, finished = false) {
    if (!travOut) return;
    travOut.style.display = 'flex';
    const cls = finished ? 'merged-group' : 'active-group';
    travOut.innerHTML = `<span style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);align-self:center;">${type}:</span>` +
      list.map(v => `<span class="merge-group-pill ${cls}">${v}</span>`).join('');
  }

  async function animatedInsert(val) {
    if (busy) return;
    busy = true;
    setCodeOp('insert');
    clearLog();
    travOut.style.display = 'none';

    if (!root) {
      root = createNode(val);
      addLog(`Árbol vacío → Insertamos ${val} como raíz.`);
      renderTree({ [val]: 'inserted' });
      busy = false;
      return;
    }

    let curr = root;
    while (curr) {
      renderTree({ [curr.val]: 'visiting' });
      await sleep(420);

      if (val === curr.val) {
        addLog(`${val} == ${curr.val} → Ya existe en el ABB (no se duplica).`);
        renderTree({ [curr.val]: 'found' });
        busy = false;
        return;
      } else if (val < curr.val) {
        addLog(`${val} < ${curr.val} → Bajamos por IZQUIERDA.`);
        if (!curr.left) {
          curr.left = createNode(val);
          addLog(`Insertamos ${val} como hijo izquierdo de ${curr.val}.`);
          renderTree({ [val]: 'inserted' });
          busy = false;
          return;
        }
        curr = curr.left;
      } else {
        addLog(`${val} > ${curr.val} → Bajamos por DERECHA.`);
        if (!curr.right) {
          curr.right = createNode(val);
          addLog(`Insertamos ${val} como hijo derecho de ${curr.val}.`);
          renderTree({ [val]: 'inserted' });
          busy = false;
          return;
        }
        curr = curr.right;
      }
    }
    busy = false;
  }

  async function animatedSearch(val) {
    if (busy) return;
    busy = true;
    setCodeOp('search');
    clearLog();
    travOut.style.display = 'none';

    let curr = root;
    while (curr) {
      renderTree({ [curr.val]: 'visiting' });
      await sleep(420);

      if (val === curr.val) {
        addLog(`Pertenece(${val}) = TRUE (encontrado).`);
        renderTree({ [curr.val]: 'found' });
        busy = false;
        return;
      } else if (val < curr.val) {
        addLog(`${val} < ${curr.val} → Buscamos en subárbol izquierdo.`);
        curr = curr.left;
      } else {
        addLog(`${val} > ${curr.val} → Buscamos en subárbol derecho.`);
        curr = curr.right;
      }
    }
    addLog(`Llegamos a NULL → Pertenece(${val}) = FALSE.`);
    renderTree();
    busy = false;
  }

  async function animatedMinMax(mode) {
    if (busy || !root) return;
    busy = true;
    setCodeOp(mode);
    clearLog();
    travOut.style.display = 'none';

    let curr = root;
    while (curr) {
      renderTree({ [curr.val]: 'visiting' });
      await sleep(420);
      const next = mode === 'min' ? curr.left : curr.right;
      if (!next) {
        addLog(`${mode === 'min' ? 'Mínimo' : 'Máximo'} encontrado: ${curr.val}.`);
        renderTree({ [curr.val]: 'found' });
        busy = false;
        return;
      }
      addLog(`Desde ${curr.val} bajamos a ${mode === 'min' ? 'IZQUIERDA' : 'DERECHA'} (${next.val}).`);
      curr = next;
    }
    busy = false;
  }

  async function runTraversal(type) {
    if (busy || !root) return;
    busy = true;
    setCodeOp(type === 'PreOrden' ? 'preorder' : type === 'InOrden' ? 'inorder' : 'postorder');
    clearLog();
    const order = [];

    function traverse(n) {
      if (!n) return;
      if (type === 'PreOrden') order.push(n.val);
      traverse(n.left);
      if (type === 'InOrden') order.push(n.val);
      traverse(n.right);
      if (type === 'PostOrden') order.push(n.val);
    }
    traverse(root);

    addLog(`Iniciando recorrido ${type}...`);
    const visited = [];
    for (const v of order) {
      visited.push(v);
      showTraversalPills(type, visited, false);
      renderTree({ [v]: 'visiting' });
      addLog(`Visitamos nodo ${v}`);
      await sleep(420);
    }
    showTraversalPills(type, order, true);
    renderTree();
    addLog(`Resultado ${type}: [${order.join(', ')}]`);
    busy = false;
  }

  function loadExample() {
    if (busy) return;
    root = null;
    [50, 30, 70, 20, 40, 60, 80].forEach(v => {
      root = insertSync(root, v);
    });
    clearLog();
    addLog('Ejemplo cargado: [50, 30, 70, 20, 40, 60, 80]. Haz clic en cualquier nodo para copiar su valor.');
    travOut.style.display = 'none';
    renderTree();
  }

  document.getElementById('bstInsertBtn').addEventListener('click', () => {
    const val = parseInt(valInput.value, 10);
    if (!isNaN(val)) {
      animatedInsert(val);
      valInput.value = '';
    }
  });

  document.getElementById('bstSearchBtn').addEventListener('click', () => {
    const val = parseInt(valInput.value, 10);
    if (!isNaN(val)) animatedSearch(val);
  });

  document.getElementById('bstDeleteBtn').addEventListener('click', () => {
    if (busy) return;
    setCodeOp('delete');
    const val = parseInt(valInput.value, 10);
    if (!isNaN(val)) {
      root = deleteSync(root, val);
      clearLog();
      addLog(`Eliminar(${val}) ejecutado manteniendo la propiedad del ABB.`);
      travOut.style.display = 'none';
      renderTree();
      valInput.value = '';
    }
  });

  document.getElementById('bstMinBtn').addEventListener('click', () => animatedMinMax('min'));
  document.getElementById('bstMaxBtn').addEventListener('click', () => animatedMinMax('max'));
  document.getElementById('bstPreOrderBtn').addEventListener('click', () => runTraversal('PreOrden'));
  document.getElementById('bstInOrderBtn').addEventListener('click', () => runTraversal('InOrden'));
  document.getElementById('bstPostOrderBtn').addEventListener('click', () => runTraversal('PostOrden'));
  document.getElementById('bstExampleBtn').addEventListener('click', loadExample);
  document.getElementById('bstClearBtn').addEventListener('click', () => {
    if (busy) return;
    root = null;
    travOut.style.display = 'none';
    clearLog();
    addLog('Árbol vaciado.');
    renderTree();
  });

  loadExample();
}

/* ==========================================================================
   2. ORDENAMIENTO VISUAL (BURBUJA Y SELECCIÓN)
   ========================================================================== */

function initSorting() {
  let arr = [42, 18, 75, 29, 64, 11, 53, 36];
  let sorting = false;

  const barsEl = document.getElementById('sortBars');
  const statsEl = document.getElementById('sortStats');
  const logEl = document.getElementById('sortLog');

  function renderBars(comparing = [], sortedFrom = arr.length) {
    const maxVal = Math.max(...arr, 10);
    barsEl.innerHTML = arr.map((val, idx) => {
      let cls = '';
      if (comparing.includes(idx)) cls = 'comparing';
      else if (idx >= sortedFrom) cls = 'sorted';
      const heightPct = Math.round((val / maxVal) * 100);
      return `<div class="sort-bar ${cls}" style="height: ${Math.max(heightPct, 14)}%;">${val}</div>`;
    }).join('');
  }

  function addSortLog(msg) {
    const div = document.createElement('div');
    div.className = 'step-log-line';
    div.textContent = msg;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
  }

  document.getElementById('sortShuffleBtn').addEventListener('click', () => {
    if (sorting) return;
    arr = Array.from({ length: 8 }, () => Math.floor(Math.random() * 85) + 10);
    statsEl.textContent = 'Comparaciones: 0';
    logEl.innerHTML = '<div class="step-log-line">Arreglo mezclado. Listo para ordenar.</div>';
    renderBars();
  });

  document.getElementById('sortBubbleBtn').addEventListener('click', async () => {
    if (sorting) return;
    sorting = true;
    logEl.innerHTML = '';
    let comps = 0;

    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < arr.length - i - 1; j++) {
        comps++;
        statsEl.textContent = `Comparaciones: ${comps}`;
        renderBars([j, j + 1], arr.length - i);
        await sleep(260);
        if (arr[j] > arr[j + 1]) {
          addSortLog(`Intercambio: ${arr[j]} > ${arr[j + 1]}`);
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          renderBars([j, j + 1], arr.length - i);
          await sleep(200);
        }
      }
    }
    renderBars([], 0);
    addSortLog(`¡Ordenamiento Burbuja completado en ${comps} comparaciones!`);
    sorting = false;
  });

  document.getElementById('sortSelectionBtn').addEventListener('click', async () => {
    if (sorting) return;
    sorting = true;
    logEl.innerHTML = '';
    let comps = 0;

    for (let i = 0; i < arr.length - 1; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) {
        comps++;
        statsEl.textContent = `Comparaciones: ${comps}`;
        renderBars([minIdx, j]);
        await sleep(240);
        if (arr[j] < arr[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        addSortLog(`Mínimo encontrado (${arr[minIdx]}): intercambio con posición ${i} (${arr[i]}).`);
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
      }
    }
    renderBars([], 0);
    addSortLog(`¡Ordenamiento por Selección completado en ${comps} comparaciones!`);
    sorting = false;
  });

  renderBars();
}

/* ==========================================================================
   3. BÚSQUEDA BINARIA
   ========================================================================== */

function initBinarySearch() {
  const arr = [4, 9, 15, 23, 31, 42, 56, 68, 77, 91];
  let searching = false;

  const cellsEl = document.getElementById('bsArrayCells');
  const targetInput = document.getElementById('bsTargetInput');
  const logEl = document.getElementById('bsLog');

  function renderCells(low = 0, high = arr.length - 1, mid = -1, foundIdx = -1) {
    cellsEl.innerHTML = arr.map((val, idx) => {
      let cls = '';
      if (idx === foundIdx) cls = 'found';
      else if (idx === mid) cls = 'mid';
      else if (idx >= low && idx <= high) cls = 'in-range';
      return `
        <div class="array-cell ${cls}">
          <strong>${val}</strong>
          <span>[${idx}]</span>
        </div>
      `;
    }).join('');
  }

  function addBsLog(msg) {
    const div = document.createElement('div');
    div.className = 'step-log-line';
    div.textContent = msg;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
  }

  document.getElementById('bsStartBtn').addEventListener('click', async () => {
    if (searching) return;
    searching = true;
    logEl.innerHTML = '';
    const target = parseInt(targetInput.value, 10);
    if (isNaN(target)) {
      searching = false;
      return;
    }

    let low = 0;
    let high = arr.length - 1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      renderCells(low, high, mid, -1);
      addBsLog(`Rango [${low}..${high}] → mid = ${mid} (valor ${arr[mid]})`);
      await sleep(650);

      if (arr[mid] === target) {
        renderCells(low, high, mid, mid);
        addBsLog(`¡Encontrado! ${target} está en el índice ${mid}.`);
        searching = false;
        return;
      } else if (arr[mid] < target) {
        addBsLog(`${arr[mid]} < ${target} → Descartamos la mitad izquierda (low = ${mid + 1}).`);
        low = mid + 1;
      } else {
        addBsLog(`${arr[mid]} > ${target} → Descartamos la mitad derecha (high = ${mid - 1}).`);
        high = mid - 1;
      }
    }

    renderCells(-1, -1, -1, -1);
    addBsLog(`El valor ${target} no se encuentra en el arreglo.`);
    searching = false;
  });

  document.getElementById('bsResetBtn').addEventListener('click', () => {
    if (searching) return;
    logEl.innerHTML = '<div class="step-log-line">Arreglo reiniciado.</div>';
    renderCells();
  });

  renderCells();
}
