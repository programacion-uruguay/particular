/**
 * ordenamiento-cartas.js — Tutorial interactivo de Ordenamiento con Cartas Españolas
 * Incluye Debugger paso a paso con resaltado de línea según lenguaje (C++, Java, Python, PSeInt)
 * y panel de variables en memoria.
 */

const SUITS = [
  { key: 'oros', name: 'Oros', symbol: '🪙' },
  { key: 'copas', name: 'Copas', symbol: '🏆' },
  { key: 'espadas', name: 'Espadas', symbol: '⚔️' },
  { key: 'bastos', name: 'Bastos', symbol: '🌿' }
];

const SPANISH_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

const CODE_TEMPLATES = {
  bubble: {
    cpp: [
      'void burbuja(int arr[], int n) {',
      '  for (int i = 0; i < n - 1; i++) {',
      '    for (int j = 0; j < n - i - 1; j++) {',
      '      if (arr[j] > arr[j + 1]) {',
      '        swap(arr[j], arr[j + 1]);',
      '      }',
      '    }',
      '  }',
      '}'
    ],
    java: [
      'void burbuja(int[] arr) {',
      '  for (int i = 0; i < arr.length - 1; i++) {',
      '    for (int j = 0; j < arr.length - i - 1; j++) {',
      '      if (arr[j] > arr[j + 1]) {',
      '        int aux = arr[j]; arr[j] = arr[j+1]; arr[j+1] = aux;',
      '      }',
      '    }',
      '  }',
      '}'
    ],
    python: [
      'def burbuja(arr):',
      '    n = len(arr)',
      '    for i in range(n - 1):',
      '        for j in range(n - i - 1):',
      '            if arr[j] > arr[j + 1]:',
      '                arr[j], arr[j + 1] = arr[j + 1], arr[j]'
    ],
    pseint: [
      'SubAlgoritmo Burbuja(arr, n)',
      '  Para i <- 0 Hasta n - 2 Hacer',
      '    Para j <- 0 Hasta n - i - 2 Hacer',
      '      Si arr[j] > arr[j + 1] Entonces',
      '        aux <- arr[j]; arr[j] <- arr[j+1]; arr[j+1] <- aux',
      '      FinSi',
      '    FinPara',
      '  FinPara',
      'FinSubAlgoritmo'
    ]
  },
  selection: {
    cpp: [
      'void seleccion(int arr[], int n) {',
      '  for (int i = 0; i < n - 1; i++) {',
      '    int minIdx = i;',
      '    for (int j = i + 1; j < n; j++) {',
      '      if (arr[j] < arr[minIdx]) minIdx = j;',
      '    }',
      '    swap(arr[i], arr[minIdx]);',
      '  }',
      '}'
    ],
    java: [
      'void seleccion(int[] arr) {',
      '  for (int i = 0; i < arr.length - 1; i++) {',
      '    int minIdx = i;',
      '    for (int j = i + 1; j < arr.length; j++) {',
      '      if (arr[j] < arr[minIdx]) minIdx = j;',
      '    }',
      '    int aux = arr[i]; arr[i] = arr[minIdx]; arr[minIdx] = aux;',
      '  }',
      '}'
    ],
    python: [
      'def seleccion(arr):',
      '    for i in range(len(arr) - 1):',
      '        min_idx = i',
      '        for j in range(i + 1, len(arr)):',
      '            if arr[j] < arr[min_idx]:',
      '                min_idx = j',
      '        arr[i], arr[min_idx] = arr[min_idx], arr[i]'
    ],
    pseint: [
      'SubAlgoritmo Seleccion(arr, n)',
      '  Para i <- 0 Hasta n - 2 Hacer',
      '    minIdx <- i',
      '    Para j <- i + 1 Hasta n - 1 Hacer',
      '      Si arr[j] < arr[minIdx] Entonces minIdx <- j FinSi',
      '    FinPara',
      '    aux <- arr[i]; arr[i] <- arr[minIdx]; arr[minIdx] <- aux',
      '  FinPara',
      'FinSubAlgoritmo'
    ]
  },
  insertion: {
    cpp: [
      'void insercion(int arr[], int n) {',
      '  for (int i = 1; i < n; i++) {',
      '    int clave = arr[i], j = i - 1;',
      '    while (j >= 0 && arr[j] > clave) {',
      '      arr[j + 1] = arr[j]; j--;',
      '    }',
      '    arr[j + 1] = clave;',
      '  }',
      '}'
    ],
    java: [
      'void insercion(int[] arr) {',
      '  for (int i = 1; i < arr.length; i++) {',
      '    int clave = arr[i], j = i - 1;',
      '    while (j >= 0 && arr[j] > clave) {',
      '      arr[j + 1] = arr[j]; j--;',
      '    }',
      '    arr[j + 1] = clave;',
      '  }',
      '}'
    ],
    python: [
      'def insercion(arr):',
      '    for i in range(1, len(arr)):',
      '        clave = arr[i]',
      '        j = i - 1',
      '        while j >= 0 and arr[j] > clave:',
      '            arr[j + 1] = arr[j]; j -= 1',
      '        arr[j + 1] = clave'
    ],
    pseint: [
      'SubAlgoritmo Insercion(arr, n)',
      '  Para i <- 1 Hasta n - 1 Hacer',
      '    clave <- arr[i]; j <- i - 1',
      '    Mientras j >= 0 Y arr[j] > clave Hacer',
      '      arr[j + 1] <- arr[j]; j <- j - 1',
      '    FinMientras',
      '    arr[j + 1] <- clave',
      '  FinPara',
      'FinSubAlgoritmo'
    ]
  }
};

function createRandomHand(count = 7, allowDuplicates = false) {
  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  if (!allowDuplicates) {
    // Sin números repetidos: elegimos 7 números distintos y un palo aleatorio para cada uno
    const nums = shuffle([...SPANISH_NUMBERS]).slice(0, count);
    return nums.map((num, idx) => ({
      id: `card-inst-${idx}-${Date.now()}`,
      num,
      suit: SUITS[Math.floor(Math.random() * SUITS.length)]
    }));
  }

  // Con cartas repetidas: garantizamos al menos un par de números repetidos
  const pool = [];
  for (const s of SUITS) {
    for (const num of SPANISH_NUMBERS) {
      pool.push({ num, suit: s });
    }
  }
  shuffle(pool);
  const hand = pool.slice(0, count - 2);
  const dupNum1 = hand[0].num;
  const dupNum2 = hand[1].num;
  hand.push({ num: dupNum1, suit: SUITS[(SUITS.indexOf(hand[0].suit) + 1) % SUITS.length] });
  hand.push({ num: dupNum2, suit: SUITS[(SUITS.indexOf(hand[1].suit) + 2) % SUITS.length] });
  shuffle(hand);

  return hand.map((c, idx) => ({
    ...c,
    id: `card-inst-${idx}-${Date.now()}`
  }));
}

function buildSteps(algo, initialHand) {
  const arr = initialHand.map(c => ({ ...c }));
  const steps = [];
  let comps = 0;
  let swaps = 0;

  const pushStep = (opts) => {
    steps.push({
      cards: arr.map(c => ({ ...c })),
      comparing: opts.comparing || [],
      swapping: opts.swapping || [],
      special: opts.special ?? -1,
      specialLabel: opts.specialLabel || '',
      sorted: opts.sorted ? [...opts.sorted] : [],
      lineMap: opts.lineMap,
      vars: { ...opts.vars, comparaciones: comps, intercambios: swaps },
      msg: opts.msg
    });
  };

  if (algo === 'bubble') {
    const sorted = [];
    pushStep({
      sorted,
      lineMap: { cpp: 1, java: 1, python: 2, pseint: 1 },
      vars: { i: 0, j: '-' },
      msg: 'Inicio de Ordenamiento Burbuja.'
    });

    for (let i = 0; i < arr.length - 1; i++) {
      for (let j = 0; j < arr.length - i - 1; j++) {
        comps++;
        pushStep({
          comparing: [j, j + 1],
          sorted,
          lineMap: { cpp: 3, java: 3, python: 4, pseint: 3 },
          vars: { i, j, 'arr[j]': arr[j].num, 'arr[j+1]': arr[j + 1].num },
          msg: `Comparamos ${arr[j].num} de ${arr[j].suit.name} > ${arr[j + 1].num} de ${arr[j + 1].suit.name}`
        });

        if (arr[j].num > arr[j + 1].num) {
          swaps++;
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          pushStep({
            swapping: [j, j + 1],
            sorted,
            lineMap: { cpp: 4, java: 4, python: 5, pseint: 4 },
            vars: { i, j, 'arr[j]': arr[j].num, 'arr[j+1]': arr[j + 1].num },
            msg: `¡Es mayor! Intercambiamos posiciones ${j} y ${j + 1}.`
          });
        }
      }
      sorted.push(arr.length - 1 - i);
    }
    sorted.push(0);
    pushStep({
      sorted,
      lineMap: { cpp: 8, java: 8, python: 5, pseint: 8 },
      vars: { estado: 'Ordenado' },
      msg: `¡Mazo ordenado con Burbuja en ${comps} comparaciones y ${swaps} intercambios!`
    });
  } else if (algo === 'selection') {
    const sorted = [];
    for (let i = 0; i < arr.length - 1; i++) {
      let minIdx = i;
      pushStep({
        special: minIdx,
        specialLabel: 'MIN',
        sorted,
        lineMap: { cpp: 2, java: 2, python: 2, pseint: 2 },
        vars: { i, minIdx, minVal: arr[minIdx].num },
        msg: `Asumimos que el mínimo está en posición ${i} (${arr[minIdx].num}).`
      });

      for (let j = i + 1; j < arr.length; j++) {
        comps++;
        pushStep({
          comparing: [j],
          special: minIdx,
          specialLabel: 'MIN',
          sorted,
          lineMap: { cpp: 4, java: 4, python: 4, pseint: 4 },
          vars: { i, j, minIdx, minVal: arr[minIdx].num },
          msg: `Comparamos ${arr[j].num} < mínimo actual (${arr[minIdx].num}).`
        });
        if (arr[j].num < arr[minIdx].num) {
          minIdx = j;
          pushStep({
            special: minIdx,
            specialLabel: 'NUEVO MIN',
            sorted,
            lineMap: { cpp: 4, java: 4, python: 5, pseint: 4 },
            vars: { i, j, minIdx, minVal: arr[minIdx].num },
            msg: `Nuevo mínimo encontrado en posición ${minIdx}: ${arr[minIdx].num}.`
          });
        }
      }

      if (minIdx !== i) {
        swaps++;
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        pushStep({
          swapping: [i, minIdx],
          sorted,
          lineMap: { cpp: 6, java: 6, python: 6, pseint: 6 },
          vars: { i, minIdx },
          msg: `Intercambiamos posición ${i} con el mínimo en ${minIdx}.`
        });
      }
      sorted.push(i);
    }
    sorted.push(arr.length - 1);
    pushStep({
      sorted,
      lineMap: { cpp: 8, java: 8, python: 6, pseint: 8 },
      vars: { estado: 'Ordenado' },
      msg: `¡Mazo ordenado por Selección en ${comps} comparaciones y ${swaps} intercambios!`
    });
  } else if (algo === 'insertion') {
    const sorted = [0];
    for (let i = 1; i < arr.length; i++) {
      const clave = { ...arr[i] };
      let j = i - 1;
      pushStep({
        special: i,
        specialLabel: 'CLAVE',
        sorted,
        lineMap: { cpp: 2, java: 2, python: 2, pseint: 2 },
        vars: { i, j, clave: clave.num },
        msg: `Tomamos clave = ${clave.num} de ${clave.suit.name} para insertarla en la parte ordenada.`
      });

      while (j >= 0) {
        comps++;
        pushStep({
          comparing: [j],
          special: j + 1,
          specialLabel: 'HUECO',
          sorted,
          lineMap: { cpp: 3, java: 3, python: 4, pseint: 3 },
          vars: { i, j, clave: clave.num, 'arr[j]': arr[j].num },
          msg: `¿${arr[j].num} > ${clave.num}?`
        });
        if (arr[j].num > clave.num) {
          swaps++;
          arr[j + 1] = { ...arr[j] };
          j--;
          pushStep({
            swapping: [j + 1, j + 2],
            sorted,
            lineMap: { cpp: 4, java: 4, python: 5, pseint: 4 },
            vars: { i, j, clave: clave.num },
            msg: `Desplazamos ${arr[j + 2].num} una posición a la derecha.`
          });
        } else {
          break;
        }
      }
      arr[j + 1] = clave;
      sorted.push(i);
      pushStep({
        swapping: [j + 1],
        sorted,
        lineMap: { cpp: 6, java: 6, python: 6, pseint: 6 },
        vars: { i, j, insertadoEn: j + 1 },
        msg: `Insertamos clave ${clave.num} en la posición ${j + 1}.`
      });
    }
    pushStep({
      sorted: arr.map((_, idx) => idx),
      lineMap: { cpp: 8, java: 8, python: 6, pseint: 8 },
      vars: { estado: 'Ordenado' },
      msg: `¡Mazo ordenado por Inserción en ${comps} comparaciones!`
    });
  }

  return steps;
}

document.addEventListener('DOMContentLoaded', () => {
  const deckEl = document.getElementById('spanishDeck');
  if (!deckEl) return;

  const algoSelect = document.getElementById('sortAlgoSelect');
  const langSelect = document.getElementById('sortLangSelect');
  const speedSelect = document.getElementById('sortSpeedSelect');
  const prevBtn = document.getElementById('dbgPrevBtn');
  const nextBtn = document.getElementById('dbgNextBtn');
  const playBtn = document.getElementById('dbgPlayBtn');
  const resetBtn = document.getElementById('dbgResetBtn');
  const shuffleBtn = document.getElementById('dbgShuffleBtn');
  const allowDupCheckbox = document.getElementById('sortAllowDuplicates');

  const stepMsgEl = document.getElementById('dbgStepMsg');
  const stepCounterEl = document.getElementById('dbgStepCounter');
  const codePanelEl = document.getElementById('dbgCodePanel');
  const varWatchEl = document.getElementById('dbgVarWatch');

  let hand = createRandomHand(7, allowDupCheckbox ? allowDupCheckbox.checked : false);
  let steps = [];
  let stepIdx = 0;
  let timer = null;

  function stopAutoPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
      playBtn.textContent = '▶ Reproducir';
    }
  }

  function rebuildTrace() {
    stopAutoPlay();
    steps = buildSteps(algoSelect.value, hand);
    stepIdx = 0;
    renderFrame();
  }

  function renderFrame() {
    const step = steps[stepIdx];
    const lang = langSelect.value;
    const codeLines = CODE_TEMPLATES[algoSelect.value][lang];
    const activeLine = step.lineMap ? step.lineMap[lang] : -1;

    // FIRST: guardar posiciones actuales antes de reordenar
    const prevRects = {};
    deckEl.querySelectorAll('.spanish-card[data-card-id]').forEach(el => {
      prevRects[el.dataset.cardId] = el.getBoundingClientRect();
    });

    // 1. Cartas Españolas (imágenes originales de la baraja)
    deckEl.innerHTML = step.cards.map((card, idx) => {
      let cls = '';
      let badge = '';
      if (step.swapping.includes(idx)) {
        cls = 'swapping';
        badge = `<span class="card-role-badge swapping">SWAP</span>`;
      } else if (step.comparing.includes(idx)) {
        cls = 'comparing';
        badge = `<span class="card-role-badge comparing">COMP</span>`;
      } else if (idx === step.special) {
        cls = 'special';
        badge = `<span class="card-role-badge special">${step.specialLabel}</span>`;
      } else if (step.sorted.includes(idx)) {
        cls = 'sorted';
        badge = `<span class="card-role-badge sorted">✓</span>`;
      }

      const numPadded = String(card.num).padStart(2, '0');
      const imgSrc = `../assets/img/baraja/${numPadded}-${card.suit.key}.png`;

      return `
        <div class="spanish-card ${cls}" data-card-id="${card.id}" title="${card.num} de ${card.suit.name}">
          ${badge}
          <img class="spanish-card-img" src="${imgSrc}" alt="${card.num} de ${card.suit.name}" loading="eager" />
        </div>
      `;
    }).join('');

    // LAST + INVERT + PLAY: animar suavemente el desplazamiento de cada carta que cambió de lugar
    const newCards = deckEl.querySelectorAll('.spanish-card[data-card-id]');
    newCards.forEach(el => {
      const prev = prevRects[el.dataset.cardId];
      if (!prev) return;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (dx !== 0 || dy !== 0) {
        el.style.transition = 'none';
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      }
    });

    // Forzar reflow para iniciar la transición hacia la nueva posición
    void deckEl.offsetWidth;

    newCards.forEach(el => {
      if (el.style.transform) {
        el.style.transition = 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = '';
        el.addEventListener('transitionend', () => {
          el.style.transition = '';
        }, { once: true });
      }
    });

    // 2. Código con línea activa de debugger
    codePanelEl.innerHTML = codeLines.map((lineText, idx) => `
      <div class="code-line ${idx === activeLine ? 'active-line' : ''}">
        <span class="code-line-num">${idx + 1}</span>
        <span>${lineText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>
      </div>
    `).join('');

    // 3. Variables en memoria
    varWatchEl.innerHTML = Object.entries(step.vars).map(([k, v]) => `
      <div class="var-watch-box">
        <span>${k}</span>
        <strong>${v}</strong>
      </div>
    `).join('');

    // 4. Mensaje y contador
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
    hand = createRandomHand(7, allowDupCheckbox ? allowDupCheckbox.checked : false);
    rebuildTrace();
  });

  if (allowDupCheckbox) {
    allowDupCheckbox.addEventListener('change', () => {
      hand = createRandomHand(7, allowDupCheckbox.checked);
      rebuildTrace();
    });
  }

  playBtn.addEventListener('click', () => {
    if (timer) {
      stopAutoPlay();
      return;
    }
    if (stepIdx >= steps.length - 1) stepIdx = 0;
    playBtn.textContent = '⏸ Pausar';
    const ms = Number(speedSelect.value) || 700;
    timer = setInterval(() => {
      if (stepIdx < steps.length - 1) {
        stepIdx++;
        renderFrame();
      } else {
        stopAutoPlay();
      }
    }, ms);
  });

  algoSelect.addEventListener('change', rebuildTrace);
  langSelect.addEventListener('change', renderFrame);

  rebuildTrace();
});
