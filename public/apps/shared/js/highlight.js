/**
 * highlight.js — Resaltado de sintaxis para bloques de código en visualizadores.
 * Extraído exactamente de legacy/assets/js/data.js.
 */

function highlightCode(code) {
  const escaped = String(code)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const tokenRegex = /(\/\/[^\n]*|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(void|int|bool|boolean|struct|typedef|if|else|while|for|return|new|delete|nullptr|NULL|def|elif|in|range|not|and|or|True|False|None|Algoritmo|FinAlgoritmo|SubAlgoritmo|FinSubAlgoritmo|Funcion|FinFuncion|Si|Entonces|Sino|FinSi|Mientras|Hacer|FinMientras|Para|Hasta|Con|Paso|FinPara|Escribir|Leer|Definir|Como|Retornar|Por|Referencia|NULO|Verdadero|Falso|Y|O|NO|trunc)\b|\b(ABB|Nodo|nodoABB|nodoLista|Entero|Real|Caracter|Logico)\b|\b(\d+(?:\.\d+)?)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g;

  return escaped.replace(tokenRegex, (match, cmt, str, kw, type, num, fn) => {
    if (cmt) return `<span class="tok-cmt">${cmt}</span>`;
    if (str) return `<span class="tok-str">${str}</span>`;
    if (kw) return `<span class="tok-kw">${kw}</span>`;
    if (type) return `<span class="tok-type">${type}</span>`;
    if (num) return `<span class="tok-num">${num}</span>`;
    if (fn) return `<span class="tok-fn">${fn}</span>`;
    return match;
  });
}
