/**
 * pseint.js — Intérprete de Pseudocódigo estilo PSeInt Online (100% cliente)
 * Soporta: Algoritmo/Proceso, Definir, Escribir, Leer, Si/Sino/FinSi,
 * Para/FinPara, Mientras/FinMientras, Repetir/Hasta Que, operadores Y/O/NO/MOD.
 */

const PSEINT_PRESETS = {
  suma: `Algoritmo SumaDeDosNumeros
\tDefinir a, b, suma Como Entero
\tEscribir "Ingresa el primer número:"
\tLeer a
\tEscribir "Ingresa el segundo número:"
\tLeer b
\tsuma <- a + b
\tEscribir "La suma es: ", suma
FinAlgoritmo`,

  condicional: `Algoritmo ClasificarNota
\tDefinir nota Como Real
\tEscribir "Ingresa tu calificación (0 a 12):"
\tLeer nota
\tSi nota >= 6 Entonces
\t\tEscribir "¡Aprobado con ", nota, "!"
\tSino
\t\tEscribir "A examen. Nota obtenida: ", nota
\tFinSi
FinAlgoritmo`,

  para: `Algoritmo TablaDeMultiplicar
\tDefinir num, i Como Entero
\tEscribir "¿Qué tabla quieres ver?"
\tLeer num
\tPara i <- 1 Hasta 10 Con Paso 1 Hacer
\t\tEscribir num, " x ", i, " = ", num * i
\tFinPara
FinAlgoritmo`,

  mientras: `Algoritmo CuentaRegresiva
\tDefinir n Como Entero
\tn <- 5
\tMientras n > 0 Hacer
\t\tEscribir "Faltan ", n, " segundos..."
\t\tn <- n - 1
\tFinMientras
\tEscribir "¡Despegue!"
FinAlgoritmo`
};

function convertCondition(cond) {
  let c = cond.trim();
  // Reemplazar operadores lógicos y relacionales fuera de comillas simples/dobles
  c = c.replace(/<>/g, '!==');
  c = c.replace(/<=/g, '__LE__').replace(/>=/g, '__GE__');
  c = c.replace(/=/g, '===');
  c = c.replace(/__LE__/g, '<=').replace(/__GE__/g, '>=');
  c = c.replace(/\bY\b/gi, '&&');
  c = c.replace(/\bO\b/gi, '||');
  c = c.replace(/\bNO\b/gi, '!');
  c = c.replace(/\bMOD\b/gi, '%');
  c = c.replace(/\bVerdadero\b/gi, 'true');
  c = c.replace(/\bFalso\b/gi, 'false');
  c = c.replace(/\^/g, '**');
  return c;
}

function convertExpr(expr) {
  let e = expr.trim();
  e = e.replace(/\bMOD\b/gi, '%');
  e = e.replace(/\bVerdadero\b/gi, 'true');
  e = e.replace(/\bFalso\b/gi, 'false');
  e = e.replace(/\^/g, '**');
  return e;
}

function transpilePSeIntToJS(source) {
  const rawLines = source.split(/\r?\n/);
  const jsLines = [
    'const raiz = Math.sqrt, rc = Math.sqrt, abs = Math.abs, trunc = Math.trunc, redon = Math.round;',
    'const azar = (n) => Math.floor(Math.random() * n);',
    'const aleatorio = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;',
    'const longitud = (s) => String(s).length;',
    'const mayusculas = (s) => String(s).toUpperCase();',
    'const minusculas = (s) => String(s).toLowerCase();',
    'let __loopGuard = 0;'
  ];

  for (let i = 0; i < rawLines.length; i++) {
    let line = rawLines[i].replace(/\/\/.*$/, '').trim();
    if (!line) continue;
    if (line.endsWith(';')) line = line.slice(0, -1).trim();

    if (/^(Algoritmo|Proceso)\b/i.test(line)) continue;
    if (/^(FinAlgoritmo|FinProceso)\b/i.test(line)) continue;

    // Definir x, y Como Tipo
    const defMatch = line.match(/^Definir\s+(.+?)\s+Como\s+\w+$/i);
    if (defMatch) {
      const vars = defMatch[1].split(',').map(v => v.trim()).filter(Boolean);
      jsLines.push(`let ${vars.map(v => `${v} = 0`).join(', ')};`);
      continue;
    }

    // Escribir / Imprimir
    const writeMatch = line.match(/^(?:Escribir|Imprimir)(\s+Sin\s+Saltar)?\s+(.+)$/i);
    if (writeMatch) {
      const args = convertExpr(writeMatch[2]);
      jsLines.push(`__print(${args});`);
      continue;
    }

    // Leer var1, var2
    const readMatch = line.match(/^Leer\s+(.+)$/i);
    if (readMatch) {
      const vars = readMatch[1].split(',').map(v => v.trim()).filter(Boolean);
      vars.forEach(v => {
        jsLines.push(`${v} = __read("${v}");`);
      });
      continue;
    }

    // Si ... Entonces
    const ifMatch = line.match(/^Si\s+(.+?)\s+Entonces$/i);
    if (ifMatch) {
      jsLines.push(`if (${convertCondition(ifMatch[1])}) {`);
      continue;
    }

    if (/^(Sino|SiNo)$/i.test(line)) {
      jsLines.push(`} else {`);
      continue;
    }

    if (/^FinSi$/i.test(line)) {
      jsLines.push(`}`);
      continue;
    }

    // Mientras ... Hacer
    const whileMatch = line.match(/^Mientras\s+(.+?)\s+Hacer$/i);
    if (whileMatch) {
      jsLines.push(`while (${convertCondition(whileMatch[1])}) { if (++__loopGuard > 10000) throw new Error("Límite de iteraciones alcanzado (posible ciclo infinito)");`);
      continue;
    }

    if (/^FinMientras$/i.test(line)) {
      jsLines.push(`}`);
      continue;
    }

    // Repetir ... Hasta Que
    if (/^Repetir$/i.test(line)) {
      jsLines.push(`do { if (++__loopGuard > 10000) throw new Error("Límite de iteraciones alcanzado (posible ciclo infinito)");`);
      continue;
    }

    const untilMatch = line.match(/^Hasta\s+Que\s+(.+)$/i);
    if (untilMatch) {
      jsLines.push(`} while (!(${convertCondition(untilMatch[1])}));`);
      continue;
    }

    // Para i <- ini Hasta fin [Con Paso p] Hacer
    const forMatch = line.match(/^Para\s+(\w+)\s*(?:<-|=)\s*(.+?)\s+Hasta\s+(.+?)(?:\s+Con\s+Paso\s+(.+?))?\s+Hacer$/i);
    if (forMatch) {
      const [, v, start, end, step] = forMatch;
      const stepExpr = step ? convertExpr(step) : '1';
      jsLines.push(`for (${v} = ${convertExpr(start)}; (${stepExpr}) >= 0 ? ${v} <= ${convertExpr(end)} : ${v} >= ${convertExpr(end)}; ${v} += (${stepExpr})) { if (++__loopGuard > 10000) throw new Error("Límite de iteraciones alcanzado");`);
      continue;
    }

    if (/^FinPara$/i.test(line)) {
      jsLines.push(`}`);
      continue;
    }

    // Asignación: var <- expr
    const assignMatch = line.match(/^(\w+(?:\[.+?\])?)\s*<-\s*(.+)$/);
    if (assignMatch) {
      jsLines.push(`${assignMatch[1]} = ${convertExpr(assignMatch[2])};`);
      continue;
    }

    throw new Error(`Línea ${i + 1} no reconocida: "${line}"`);
  }

  return jsLines.join('\n');
}

document.addEventListener('DOMContentLoaded', () => {
  const editor = document.getElementById('pseintEditor');
  const output = document.getElementById('pseintOutput');
  const jsPreview = document.getElementById('pseintJsPreview');
  const presetSelect = document.getElementById('pseintPresetSelect');
  const runBtn = document.getElementById('pseintRunBtn');
  const clearBtn = document.getElementById('pseintClearBtn');

  if (!editor) return;

  editor.value = PSEINT_PRESETS.suma;

  presetSelect.addEventListener('change', () => {
    editor.value = PSEINT_PRESETS[presetSelect.value];
    output.textContent = 'Listo para ejecutar...';
    if (jsPreview) jsPreview.textContent = '';
  });

  clearBtn.addEventListener('click', () => {
    output.textContent = 'Consola limpia.';
  });

  runBtn.addEventListener('click', () => {
    const outLines = [];
    const __print = (...args) => {
      outLines.push(args.map(a => (a === undefined ? '' : String(a))).join(''));
    };
    const __read = (varName) => {
      const val = window.prompt(`Leer ${varName}:`, '');
      if (val === null) throw new Error('Ejecución cancelada por el usuario.');
      const trimmed = val.trim();
      if (trimmed !== '' && !isNaN(Number(trimmed))) return Number(trimmed);
      return val;
    };

    try {
      const jsCode = transpilePSeIntToJS(editor.value);
      if (jsPreview) jsPreview.textContent = jsCode;
      const fn = new Function('__print', '__read', jsCode);
      fn(__print, __read);
      output.textContent = outLines.length ? outLines.join('\n') : '(Algoritmo ejecutado sin salida)';
    } catch (err) {
      output.textContent = `Error: ${err.message}`;
    }
  });
});
