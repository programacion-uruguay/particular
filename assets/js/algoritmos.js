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
  cpp: `Nodo* insertar(Nodo* raiz, int val) {\n  if (raiz == nullptr) return new Nodo(val);\n  if (val < raiz->dato)\n    raiz->izq = insertar(raiz->izq, val);\n  else if (val > raiz->dato)\n    raiz->der = insertar(raiz->der, val);\n  return raiz;\n}`,
  java: `Nodo insertar(Nodo raiz, int val) {\n  if (raiz == null) return new Nodo(val);\n  if (val < raiz.dato)\n    raiz.izq = insertar(raiz.izq, val);\n  else if (val > raiz.dato)\n    raiz.der = insertar(raiz.der, val);\n  return raiz;\n}`,
  python: `def insertar(raiz, val):\n    if raiz is None:\n        return Nodo(val)\n    if val < raiz.dato:\n        raiz.izq = insertar(raiz.izq, val)\n    elif val > raiz.dato:\n        raiz.der = insertar(raiz.der, val)\n    return raiz`
};

function initBST() {
  let root = null;
  let busy = false;

  const svg = document.getElementById('bstSvg');
  const logEl = document.getElementById('bstLog');
  const travOut = document.getElementById('bstTraversalOutput');
  const valInput = document.getElementById('bstValueInput');
  const langSelect = document.getElementById('bstLangSelect');
  const codeBlock = document.getElementById('bstCodeBlock');

  codeBlock.textContent = BST_CODES[langSelect.value];
  langSelect.addEventListener('change', () => {
    codeBlock.textContent = BST_CODES[langSelect.value];
  });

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

  function layoutTree(node, x, y, dx) {
    if (!node) return;
    node.x = x;
    node.y = y;
    layoutTree(node.left, x - dx, y + 66, Math.max(dx * 0.52, 28));
    layoutTree(node.right, x + dx, y + 66, Math.max(dx * 0.52, 28));
  }

  function renderTree(highlightMap = {}) {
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
      if (n.left) edges.push([n, n.left]);
      if (n.right) edges.push([n, n.right]);
      nodes.push(n);
      collect(n.left);
      collect(n.right);
    }
    collect(root);

    edges.forEach(([a, b]) => {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', b.x);
      line.setAttribute('y2', b.y);
      line.setAttribute('class', 'bst-edge');
      svg.appendChild(line);
    });

    nodes.forEach(n => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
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

  async function animatedInsert(val) {
    if (busy) return;
    busy = true;
    clearLog();
    travOut.textContent = '';

    if (!root) {
      root = createNode(val);
      addLog(`El árbol estaba vacío. Insertamos ${val} como raíz.`);
      renderTree({ [val]: 'inserted' });
      busy = false;
      return;
    }

    let curr = root;
    while (curr) {
      renderTree({ [curr.val]: 'visiting' });
      await sleep(450);

      if (val === curr.val) {
        addLog(`${val} == ${curr.val} → El valor ya existe en el ABB (no se duplica).`);
        renderTree({ [curr.val]: 'found' });
        busy = false;
        return;
      } else if (val < curr.val) {
        addLog(`${val} < ${curr.val} → Bajamos por el subárbol IZQUIERDO.`);
        if (!curr.left) {
          curr.left = createNode(val);
          addLog(`Espacio libre encontrado. Insertamos ${val} a la izquierda de ${curr.val}.`);
          renderTree({ [val]: 'inserted' });
          busy = false;
          return;
        }
        curr = curr.left;
      } else {
        addLog(`${val} > ${curr.val} → Bajamos por el subárbol DERECHO.`);
        if (!curr.right) {
          curr.right = createNode(val);
          addLog(`Espacio libre encontrado. Insertamos ${val} a la derecha de ${curr.val}.`);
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
    clearLog();
    travOut.textContent = '';

    let curr = root;
    while (curr) {
      renderTree({ [curr.val]: 'visiting' });
      await sleep(450);

      if (val === curr.val) {
        addLog(`¡Encontrado! ${val} == ${curr.val}.`);
        renderTree({ [curr.val]: 'found' });
        busy = false;
        return;
      } else if (val < curr.val) {
        addLog(`${val} < ${curr.val} → Buscamos a la IZQUIERDA.`);
        curr = curr.left;
      } else {
        addLog(`${val} > ${curr.val} → Buscamos a la DERECHA.`);
        curr = curr.right;
      }
    }
    addLog(`Llegamos a NULL. El valor ${val} no está en el árbol.`);
    renderTree();
    busy = false;
  }

  async function runTraversal(type) {
    if (busy || !root) return;
    busy = true;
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

    addLog(`Recorrido ${type} iniciado...`);
    const visited = [];
    for (const v of order) {
      visited.push(v);
      travOut.textContent = `${type}: [${visited.join(', ')}]`;
      renderTree({ [v]: 'visiting' });
      await sleep(400);
    }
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
    addLog('Ejemplo cargado: [50, 30, 70, 20, 40, 60, 80].');
    travOut.textContent = '';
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
    const val = parseInt(valInput.value, 10);
    if (!isNaN(val)) {
      root = deleteSync(root, val);
      clearLog();
      addLog(`Se eliminó el valor ${val} (si existía) manteniendo la propiedad del ABB.`);
      renderTree();
      valInput.value = '';
    }
  });

  document.getElementById('bstInOrderBtn').addEventListener('click', () => runTraversal('InOrden'));
  document.getElementById('bstPreOrderBtn').addEventListener('click', () => runTraversal('PreOrden'));
  document.getElementById('bstPostOrderBtn').addEventListener('click', () => runTraversal('PostOrden'));
  document.getElementById('bstExampleBtn').addEventListener('click', loadExample);
  document.getElementById('bstClearBtn').addEventListener('click', () => {
    if (busy) return;
    root = null;
    travOut.textContent = '';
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
