/**
 * busqueda-binaria-cartas.js — Tutorial visual de Búsqueda Binaria con Cartas Españolas
 * Marca claramente IZQ, MEDIO y DER, atenúa las cartas descartadas y depura en C++, Java, Python y PSeInt.
 */

const BS_SUITS = [
  { key: 'oros', name: 'Oros' },
  { key: 'copas', name: 'Copas' },
  { key: 'espadas', name: 'Espadas' },
  { key: 'bastos', name: 'Bastos' }
];

const BS_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

const BS_CODE_TEMPLATES = {
  cpp: [
    'int busquedaBinaria(int arr[], int n, int buscado) {',
    '  int izq = 0, der = n - 1;',
    '  while (izq <= der) {',
    '    int medio = izq + (der - izq) / 2;',
    '    if (arr[medio] == buscado) return medio;',
    '    if (arr[medio] < buscado) izq = medio + 1;',
    '    else der = medio - 1;',
    '  }',
    '  return -1;',
    '}'
  ],
  java: [
    'int busquedaBinaria(int[] arr, int buscado) {',
    '  int izq = 0, der = arr.length - 1;',
    '  while (izq <= der) {',
    '    int medio = izq + (der - izq) / 2;',
    '    if (arr[medio] == buscado) return medio;',
    '    if (arr[medio] < buscado) izq = medio + 1;',
    '    else der = medio - 1;',
    '  }',
    '  return -1;',
    '}'
  ],
  python: [
    'def busqueda_binaria(arr, buscado):',
    '    izq, der = 0, len(arr) - 1',
    '    while izq <= der:',
    '        medio = (izq + der) // 2',
    '        if arr[medio] == buscado: return medio',
    '        if arr[medio] < buscado: izq = medio + 1',
    '        else: der = medio - 1',
    '    return -1'
  ],
  pseint: [
    'Funcion pos <- BusquedaBinaria(arr, n, buscado)',
    '  izq <- 0; der <- n - 1',
    '  Mientras izq <= der Hacer',
    '    medio <- trunc((izq + der) / 2)',
    '    Si arr[medio] = buscado Entonces Retornar medio FinSi',
    '    Si arr[medio] < buscado Entonces izq <- medio + 1',
    '    Sino der <- medio - 1 FinSi',
    '  FinMientras',
    '  Retornar -1',
    'FinFuncion'
  ]
};

function createSortedHand(count = 9) {
  const nums = [...BS_NUMBERS];
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  const picked = nums.slice(0, count).sort((a, b) => a - b);
  return picked.map((num, idx) => ({
    id: `bs-${idx}-${num}`,
    num,
    suit: BS_SUITS[Math.floor(Math.random() * BS_SUITS.length)]
  }));
}

function buildBinarySearchSteps(hand, target) {
  const steps = [];
  let izq = 0;
  let der = hand.length - 1;
  let pasos = 0;

  steps.push({
    izq,
    der,
    medio: -1,
    found: -1,
    lineMap: { cpp: 1, java: 1, python: 1, pseint: 1 },
    vars: { buscado: target, izq, medio: '-', der, pasos },
    msg: `Iniciamos con todo el mazo ordenado: izq = 0, der = ${der}. Buscamos el ${target}.`
  });

  while (izq <= der) {
    pasos++;
    const medio = Math.floor((izq + der) / 2);
    const valMedio = hand[medio].num;

    steps.push({
      izq,
      der,
      medio,
      found: -1,
      lineMap: { cpp: 3, java: 3, python: 3, pseint: 3 },
      vars: { buscado: target, izq, medio, der, 'arr[medio]': valMedio, pasos },
      msg: `Calculamos medio = trunc((${izq} + ${der}) / 2) = ${medio}. La carta del medio es ${valMedio} de ${hand[medio].suit.name}.`
    });

    if (valMedio === target) {
      steps.push({
        izq,
        der,
        medio,
        found: medio,
        lineMap: { cpp: 4, java: 4, python: 4, pseint: 4 },
        vars: { buscado: target, izq, medio, der, 'arr[medio]': valMedio, pasos },
        msg: `¡ENCONTRADO! arr[${medio}] = ${valMedio} es igual a ${target} en solo ${pasos} comparación(es).`
      });
      return steps;
    }

    if (valMedio < target) {
      const nextIzq = medio + 1;
      steps.push({
        izq: nextIzq,
        der,
        medio: -1,
        found: -1,
        lineMap: { cpp: 5, java: 5, python: 5, pseint: 5 },
        vars: { buscado: target, izq: nextIzq, medio, der, pasos },
        msg: `${valMedio} < ${target} → Descartamos la mitad izquierda [0..${medio}]. Ahora izq = ${nextIzq}.`
      });
      izq = nextIzq;
    } else {
      const nextDer = medio - 1;
      steps.push({
        izq,
        der: nextDer,
        medio: -1,
        found: -1,
        lineMap: { cpp: 6, java: 6, python: 6, pseint: 6 },
        vars: { buscado: target, izq, medio, der: nextDer, pasos },
        msg: `${valMedio} > ${target} → Descartamos la mitad derecha [${medio}..${hand.length - 1}]. Ahora der = ${nextDer}.`
      });
      der = nextDer;
    }
  }

  steps.push({
    izq,
    der,
    medio: -1,
    found: -1,
    lineMap: { cpp: 8, java: 8, python: 7, pseint: 8 },
    vars: { buscado: target, izq, medio: '-', der, resultado: -1, pasos },
    msg: `izq (${izq}) > der (${der}): el rango quedó vacío. La carta ${target} no está en el mazo (retorna -1).`
  });

  return steps;
}

document.addEventListener('DOMContentLoaded', () => {
  const deckEl = document.getElementById('bsSpanishDeck');
  if (!deckEl) return;

  const targetInput = document.getElementById('bsTargetInput');
  const applyTargetBtn = document.getElementById('bsApplyTargetBtn');
  const langSelect = document.getElementById('bsLangSelect');
  const speedSelect = document.getElementById('bsSpeedSelect');
  const resetBtn = document.getElementById('bsDbgResetBtn');
  const prevBtn = document.getElementById('bsDbgPrevBtn');
  const nextBtn = document.getElementById('bsDbgNextBtn');
  const playBtn = document.getElementById('bsDbgPlayBtn');
  const shuffleBtn = document.getElementById('bsNewHandBtn');

  const stepMsgEl = document.getElementById('bsStepMsg');
  const stepCounterEl = document.getElementById('bsStepCounter');
  const codePanelEl = document.getElementById('bsCodePanel');
  const varWatchEl = document.getElementById('bsVarWatch');

  let hand = createSortedHand(9);
  let steps = [];
  let stepIdx = 0;
  let timer = null;

  function renderDeckShell() {
    deckEl.innerHTML = hand.map((card, idx) => {
      const numPadded = String(card.num).padStart(2, '0');
      const imgSrc = `../assets/img/baraja/${numPadded}-${card.suit.key}.png`;
      return `
        <div class="bs-card-slot" data-slot-idx="${idx}">
          <div class="bs-pointer-row"></div>
          <div class="spanish-card" data-card-num="${card.num}" style="cursor: pointer;" title="Clic para buscar el ${card.num}">
            <img class="spanish-card-img" src="${imgSrc}" alt="${card.num} de ${card.suit.name}" loading="eager" />
          </div>
          <span class="bs-card-index">[${idx}]</span>
        </div>
      `;
    }).join('');

    deckEl.querySelectorAll('.spanish-card[data-card-num]').forEach(el => {
      el.addEventListener('click', () => {
        targetInput.value = el.dataset.cardNum;
        rebuildTrace();
      });
    });
  }

  function stopAutoPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
      playBtn.textContent = '▶ Reproducir';
    }
  }

  function rebuildTrace() {
    stopAutoPlay();
    const targetVal = parseInt(targetInput.value, 10);
    const safeTarget = isNaN(targetVal) ? hand[0].num : targetVal;
    targetInput.value = String(safeTarget);
    steps = buildBinarySearchSteps(hand, safeTarget);
    stepIdx = 0;
    renderFrame();
  }

  function renderFrame() {
    const step = steps[stepIdx];
    const lang = langSelect.value;
    const codeLines = BS_CODE_TEMPLATES[lang];
    const activeLine = step.lineMap ? step.lineMap[lang] : -1;

    // FIRST: guardar posiciones actuales de los punteros IZQ, MEDIO, DER
    const prevPtrRects = {};
    deckEl.querySelectorAll('.bs-ptr[data-ptr-key]').forEach(el => {
      prevPtrRects[el.dataset.ptrKey] = el.getBoundingClientRect();
    });

    // Actualizar cada carta y sus punteros sin destruir el <img>
    hand.forEach((card, idx) => {
      const slotEl = deckEl.querySelector(`.bs-card-slot[data-slot-idx="${idx}"]`);
      if (!slotEl) return;
      const cardEl = slotEl.querySelector('.spanish-card');
      const ptrRow = slotEl.querySelector('.bs-pointer-row');

      const inRange = idx >= step.izq && idx <= step.der;
      const isIzq = idx === step.izq && step.izq <= step.der;
      const isDer = idx === step.der && step.izq <= step.der;
      const isMid = idx === step.medio;
      const isFound = idx === step.found;

      cardEl.className = 'spanish-card';
      if (isFound) cardEl.classList.add('bs-found');
      else if (isMid) cardEl.classList.add('bs-mid');
      else if (!inRange) cardEl.classList.add('bs-discarded');
      else if (isIzq) cardEl.classList.add('bs-izq');
      else if (isDer) cardEl.classList.add('bs-der');

      const ptrs = [];
      if (isFound) {
        ptrs.push(`<span class="bs-ptr bs-ptr-found" data-ptr-key="found">✓ ENCONTRADO</span>`);
      } else {
        if (isIzq) ptrs.push(`<span class="bs-ptr bs-ptr-izq" data-ptr-key="izq">IZQ</span>`);
        if (isMid) ptrs.push(`<span class="bs-ptr bs-ptr-mid" data-ptr-key="mid">MEDIO</span>`);
        if (isDer) ptrs.push(`<span class="bs-ptr bs-ptr-der" data-ptr-key="der">DER</span>`);
      }
      ptrRow.innerHTML = ptrs.join('');
    });

    // LAST + INVERT + PLAY: animar movimiento horizontal de los punteros IZQ, MEDIO, DER
    const newPtrs = deckEl.querySelectorAll('.bs-ptr[data-ptr-key]');
    newPtrs.forEach(el => {
      const prev = prevPtrRects[el.dataset.ptrKey];
      if (!prev) return;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (dx !== 0 || dy !== 0) {
        el.style.transition = 'none';
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      }
    });

    void deckEl.offsetWidth;

    newPtrs.forEach(el => {
      if (el.style.transform) {
        el.style.transition = 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = '';
      }
    });

    codePanelEl.innerHTML = codeLines.map((lineText, idx) => `
      <div class="code-line ${idx === activeLine ? 'active-line' : ''}">
        <span class="code-line-num">${idx + 1}</span>
        <span>${typeof highlightCode === 'function' ? highlightCode(lineText) : lineText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>
      </div>
    `).join('');

    varWatchEl.innerHTML = Object.entries(step.vars).map(([k, v]) => `
      <div class="var-watch-box">
        <span>${k}</span>
        <strong>${v}</strong>
      </div>
    `).join('');

    stepMsgEl.textContent = step.msg;
    stepCounterEl.textContent = `Paso ${stepIdx + 1} / ${steps.length}`;
    prevBtn.disabled = stepIdx === 0;
    nextBtn.disabled = stepIdx >= steps.length - 1;
  }

  prevBtn.addEventListener('click', () => {
    stopAutoPlay();
    if (stepIdx > 0) {
      stepIdx--;
      renderFrame();
    }
  });

  nextBtn.addEventListener('click', () => {
    stopAutoPlay();
    if (stepIdx < steps.length - 1) {
      stepIdx++;
      renderFrame();
    }
  });

  resetBtn.addEventListener('click', () => {
    stopAutoPlay();
    stepIdx = 0;
    renderFrame();
  });

  shuffleBtn.addEventListener('click', () => {
    hand = createSortedHand(9);
    targetInput.value = String(hand[Math.floor(hand.length * 0.65)].num);
    renderDeckShell();
    rebuildTrace();
  });

  playBtn.addEventListener('click', () => {
    if (timer) {
      stopAutoPlay();
      return;
    }
    if (stepIdx >= steps.length - 1) stepIdx = 0;
    playBtn.textContent = '⏸ Pausar';
    const ms = Number(speedSelect.value) || 800;
    timer = setInterval(() => {
      if (stepIdx < steps.length - 1) {
        stepIdx++;
        renderFrame();
      } else {
        stopAutoPlay();
      }
    }, ms);
  });

  applyTargetBtn.addEventListener('click', rebuildTrace);
  targetInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      rebuildTrace();
    }
  });
  langSelect.addEventListener('change', renderFrame);

  targetInput.value = String(hand[Math.floor(hand.length * 0.65)].num);
  renderDeckShell();
  rebuildTrace();

  // Modal flotante arrastrable del Debugger
  const floatingDbg = document.getElementById('floatingDebugger');
  const floatingHdr = document.getElementById('floatingDebuggerHeader');
  const toggleDbgBtn = document.getElementById('toggleDebuggerBtn');
  const minDbgBtn = document.getElementById('minDebuggerBtn');
  const closeDbgBtn = document.getElementById('closeDebuggerBtn');

  if (toggleDbgBtn && floatingDbg) {
    toggleDbgBtn.addEventListener('click', () => {
      floatingDbg.classList.toggle('hidden');
      floatingDbg.classList.remove('minimized');
    });
  }

  if (minDbgBtn && floatingDbg) {
    minDbgBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      floatingDbg.classList.toggle('minimized');
      minDbgBtn.textContent = floatingDbg.classList.contains('minimized') ? '+' : '—';
    });
  }

  if (closeDbgBtn && floatingDbg) {
    closeDbgBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      floatingDbg.classList.add('hidden');
    });
  }

  if (floatingHdr && floatingDbg) {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    floatingHdr.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const rect = floatingDbg.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      floatingDbg.style.right = 'auto';
      floatingDbg.style.bottom = 'auto';
      floatingDbg.style.left = `${rect.left}px`;
      floatingDbg.style.top = `${rect.top}px`;
      floatingHdr.setPointerCapture(e.pointerId);
    });

    floatingHdr.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const maxX = Math.max(0, window.innerWidth - floatingDbg.offsetWidth);
      const maxY = Math.max(0, window.innerHeight - floatingDbg.offsetHeight);
      const x = Math.min(Math.max(0, e.clientX - offsetX), maxX);
      const y = Math.min(Math.max(0, e.clientY - offsetY), maxY);
      floatingDbg.style.left = `${x}px`;
      floatingDbg.style.top = `${y}px`;
    });

    floatingHdr.addEventListener('pointerup', () => {
      dragging = false;
    });
  }
});
