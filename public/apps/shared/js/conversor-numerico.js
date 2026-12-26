/**
 * conversor-numerico.js — Conversor en tiempo real Decimal / Binario / Hexadecimal.
 * Extraído y mejorado desde legacy/assets/js/app.js.
 */

document.addEventListener('DOMContentLoaded', () => {
  const convDec = document.getElementById('convDec');
  const convBin = document.getElementById('convBin');
  const convHex = document.getElementById('convHex');
  const feedback = document.getElementById('convFeedback');
  const resetBtn = document.getElementById('convResetBtn');

  if (!convDec || !convBin || !convHex) return;

  function setFeedback(msg) {
    if (!feedback) return;
    if (!msg) {
      feedback.hidden = true;
      feedback.textContent = '';
    } else {
      feedback.hidden = false;
      feedback.textContent = msg;
    }
  }

  function clearOthers(source) {
    if (source !== convDec) convDec.value = '';
    if (source !== convBin) convBin.value = '';
    if (source !== convHex) convHex.value = '';
    setFeedback('');
  }

  convDec.addEventListener('input', () => {
    const raw = convDec.value.trim();
    if (!raw) {
      clearOthers(convDec);
      return;
    }
    if (!/^\d+$/.test(raw)) {
      setFeedback('En Decimal ingresá solo dígitos del 0 al 9.');
      return;
    }
    const val = parseInt(raw, 10);
    if (!Number.isSafeInteger(val) || val < 0) {
      setFeedback('Ingresá un número entero no negativo dentro del rango seguro.');
      return;
    }
    convBin.value = val.toString(2);
    convHex.value = val.toString(16).toUpperCase();
    setFeedback('');
  });

  convBin.addEventListener('input', () => {
    const raw = convBin.value.trim().replace(/\s+/g, '');
    if (!raw) {
      clearOthers(convBin);
      return;
    }
    if (!/^[01]+$/.test(raw)) {
      setFeedback('En Binario ingresá solo 0 y 1.');
      return;
    }
    const val = parseInt(raw, 2);
    if (!Number.isSafeInteger(val) || val < 0) {
      setFeedback('El número binario excede el rango entero seguro.');
      return;
    }
    convDec.value = val.toString(10);
    convHex.value = val.toString(16).toUpperCase();
    setFeedback('');
  });

  convHex.addEventListener('input', () => {
    const raw = convHex.value.trim().replace(/^0x/i, '');
    if (!raw) {
      clearOthers(convHex);
      return;
    }
    if (!/^[0-9a-fA-F]+$/.test(raw)) {
      setFeedback('En Hexadecimal ingresá solo dígitos 0-9 o letras A-F.');
      return;
    }
    const val = parseInt(raw, 16);
    if (!Number.isSafeInteger(val) || val < 0) {
      setFeedback('El número hexadecimal excede el rango entero seguro.');
      return;
    }
    convDec.value = val.toString(10);
    convBin.value = val.toString(2);
    setFeedback('');
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      convDec.value = '42';
      convBin.value = '101010';
      convHex.value = '2A';
      setFeedback('');
    });
  }
});
