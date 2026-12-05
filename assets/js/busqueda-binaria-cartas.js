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

  const targetSelect = document.getElementById('bsTargetSelect');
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

  function populateTargetOptions() {
    const current = Number(targetSelect.value);
    const defaultVal = hand[Math.floor(hand.length * 0.65)].num;
    targetSelect.innerHTML = BS_NUMBERS.map(n => {
      const inHand = hand.some(c => c.num === n);
      return `<option value="${n}">${n}${inHand ? '' : ' (no está)'}</option>`;
    }).join('');
    targetSelect.value = BS_NUMBERS.includes(current) ? String(current) : String(defaultVal);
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
    steps = buildBinarySearchSteps(hand, Number(targetSelect.value));
    stepIdx = 0;
    renderFrame();
  }

  function renderFrame() {
    const step = steps[stepIdx];
    const lang = langSelect.value;
    const codeLines = BS_CODE_TEMPLATES[lang];
    const activeLine = step.lineMap ? step.lineMap[lang] : -1;

    deckEl.innerHTML = hand.map((card, idx) => {
      const inRange = idx >= step.izq && idx <= step.der;
      const isIzq = idx === step.izq && step.izq <= step.der;
      const isDer = idx === step.der && step.izq <= step.der;
      const isMid = idx === step.medio;
      const isFound = idx === step.found;

      let cardCls = '';
      if (isFound) cardCls = 'bs-found';
      else if (isMid) cardCls = 'bs-mid';
      else if (!inRange) cardCls = 'bs-discarded';
      else if (isIzq) cardCls = 'bs-izq';
      else if (isDer) cardCls = 'bs-der';

      const ptrs = [];
      if (isFound) {
        ptrs.push(`<span class="bs-ptr bs-ptr-found">✓ ENCONTRADO</span>`);
      } else {
        if (isIzq) ptrs.push(`<span class="bs-ptr bs-ptr-izq">IZQ</span>`);
        if (isMid) ptrs.push(`<span class="bs-ptr bs-ptr-mid">MEDIO</span>`);
        if (isDer) ptrs.push(`<span class="bs-ptr bs-ptr-der">DER</span>`);
      }

      const numPadded = String(card.num).padStart(2, '0');
      const imgSrc = `../assets/img/baraja/${numPadded}-${card.suit.key}.png`;

      return `
        <div class="bs-card-slot">
          <div class="bs-pointer-row">${ptrs.join('')}</div>
          <div class="spanish-card ${cardCls}" data-card-num="${card.num}" style="cursor: pointer;" title="Clic para buscar el ${card.num}">
            <img class="spanish-card-img" src="${imgSrc}" alt="${card.num} de ${card.suit.name}" loading="eager" />
          </div>
          <span class="bs-card-index">[${idx}]</span>
        </div>
      `;
    }).join('');

    deckEl.querySelectorAll('.spanish-card[data-card-num]').forEach(el => {
      el.addEventListener('click', () => {
        targetSelect.value = el.dataset.cardNum;
        rebuildTrace();
      });
    });

    codePanelEl.innerHTML = codeLines.map((lineText, idx) => `
      <div class="code-line ${idx === activeLine ? 'active-line' : ''}">
        <span class="code-line-num">${idx + 1}</span>
        <span>${lineText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>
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
    populateTargetOptions();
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

  targetSelect.addEventListener('change', rebuildTrace);
  langSelect.addEventListener('change', renderFrame);

  populateTargetOptions();
  rebuildTrace();
});
