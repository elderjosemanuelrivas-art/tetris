'use strict';

// Tabla de records local: top 5 puntuaciones, mejor combo y líneas máximas.
// Persistido en localStorage; si el navegador lo bloquea, cae a un objeto
// en memoria para que el juego no se rompa (solo se pierde al recargar).

const Records = (function () {
  const KEY = 'tetris-records';
  const MAX = 5;
  let memory = null;

  function empty() {
    return { top: [], bestCombo: 0, maxLines: 0 };
  }

  function read() {
    // `memory` gana siempre que exista: se rellena cuando `setItem` falla
    // (p. ej. modo privado de Safari), y en ese caso `getItem` sigue
    // funcionando pero devolvería el valor stale guardado antes del fallo.
    if (memory) return memory;
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : empty();
    } catch (e) {
      return empty();
    }
  }

  function write(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      memory = data;
    }
  }

  function getAll() {
    const data = read();
    return {
      top: Array.isArray(data.top) ? data.top : [],
      bestCombo: data.bestCombo || 0,
      maxLines: data.maxLines || 0,
    };
  }

  // ¿Esta puntuación entraría al top 5?
  function qualifies(score) {
    const data = getAll();
    if (data.top.length < MAX) return score > 0;
    return score > data.top[data.top.length - 1].score;
  }

  // entry: { name, score, lines, level, combo }
  function add(entry) {
    const data = getAll();
    data.top.push({ ...entry, date: entry.date || null });
    data.top.sort((a, b) => b.score - a.score);
    data.top = data.top.slice(0, MAX);
    if (entry.combo > data.bestCombo) data.bestCombo = entry.combo;
    if (entry.lines > data.maxLines) data.maxLines = entry.lines;
    write(data);
    return data;
  }

  function reset() {
    memory = null;
    write(empty());
  }

  return { getAll, qualifies, add, reset };
})();
