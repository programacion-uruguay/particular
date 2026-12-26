/**
 * sandbox-js.js — Sandbox interactivo de JavaScript con consola integrada.
 * Extraído de legacy/assets/js/app.js.
 */

const SANDBOX_PRESETS = {
  binary: `// Búsqueda Binaria en arreglo ordenado\nfunction binarySearch(arr, target) {\n  let low = 0, high = arr.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (arr[mid] === target) return mid;\n    if (arr[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\n\nconst datos = [3, 8, 15, 23, 42, 56, 78];\nconsole.log("Índice del 42:", binarySearch(datos, 42));`,
  factorial: `// Factorial Recursivo\nfunction factorial(n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}\n\nfor (let i = 1; i <= 6; i++) {\n  console.log(i + "! =", factorial(i));\n}`,
  bubble: `// Ordenamiento Burbuja\nfunction bubbleSort(arr) {\n  const a = [...arr];\n  for (let i = 0; i < a.length; i++) {\n    for (let j = 0; j < a.length - i - 1; j++) {\n      if (a[j] > a[j + 1]) [a[j], a[j + 1]] = [a[j + 1], a[j]];\n    }\n  }\n  return a;\n}\n\nconsole.log("Ordenado:", bubbleSort([64, 25, 12, 22, 11]));`
};

document.addEventListener('DOMContentLoaded', () => {
  const presetSelect = document.getElementById('presetSelect');
  const codeEditor = document.getElementById('codeEditor');
  const consoleOutput = document.getElementById('consoleOutput');
  const runCodeBtn = document.getElementById('runCodeBtn');
  const clearConsoleBtn = document.getElementById('clearConsoleBtn');

  if (!codeEditor || !runCodeBtn || !consoleOutput) return;

  codeEditor.value = SANDBOX_PRESETS.binary;

  if (presetSelect) {
    presetSelect.addEventListener('change', () => {
      const preset = SANDBOX_PRESETS[presetSelect.value];
      if (preset) {
        codeEditor.value = preset;
        consoleOutput.textContent = 'Listo para ejecutar...';
      }
    });
  }

  if (clearConsoleBtn) {
    clearConsoleBtn.addEventListener('click', () => {
      consoleOutput.textContent = 'Consola limpia.';
    });
  }

  runCodeBtn.addEventListener('click', () => {
    const logs = [];
    const customConsole = {
      log: (...args) =>
        logs.push(
          args
            .map((a) => {
              if (typeof a === 'object' && a !== null) {
                try {
                  return JSON.stringify(a);
                } catch {
                  return String(a);
                }
              }
              return String(a);
            })
            .join(' ')
        )
    };
    try {
      const fn = new Function('console', codeEditor.value);
      fn(customConsole);
      consoleOutput.textContent = logs.length
        ? logs.join('\n')
        : '(Ejecutado sin salida en consola)';
    } catch (err) {
      consoleOutput.textContent = 'Error: ' + err.message;
    }
  });
});
