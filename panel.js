'use strict';

// Panel lateral: selector de skin, tabla de records y el reset de records.
// El input de NIVEL vive en el HUD (id="level", ver game.js) pero también
// se controla desde aquí. Todo aplica en caliente: nunca pausa ni
// reinicia la partida en curso (game.js expone Game.setLevel()/Game.redraw()
// para eso).

const Panel = (function () {
  const levelInput = document.getElementById('level');
  const skinSelect = document.getElementById('panel-skin-select');
  const recordsList = document.getElementById('panel-records-list');
  const bestComboEl = document.getElementById('panel-best-combo');
  const maxLinesEl = document.getElementById('panel-max-lines');
  const resetBtn = document.getElementById('panel-reset-records-btn');

  function renderRecords(highlightEntry) {
    const data = Records.getAll();
    recordsList.innerHTML = '';
    if (!data.top.length) {
      const li = document.createElement('li');
      li.className = 'record-empty';
      li.textContent = 'Sin puntuaciones todavía';
      recordsList.appendChild(li);
    } else {
      data.top.forEach((entry, i) => {
        const li = document.createElement('li');
        li.className = 'record-row';
        if (highlightEntry && entry.score === highlightEntry.score && entry.name === highlightEntry.name) {
          li.classList.add('record-highlight');
        }
        const rank = document.createElement('span');
        rank.className = 'record-rank';
        rank.textContent = i + 1;
        const name = document.createElement('span');
        name.className = 'record-name';
        name.textContent = entry.name;
        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'record-score';
        scoreSpan.textContent = entry.score.toLocaleString();
        li.append(rank, name, scoreSpan);
        recordsList.appendChild(li);
      });
    }
    bestComboEl.textContent = data.bestCombo;
    maxLinesEl.textContent = data.maxLines;
  }

  function populateSkinSelect() {
    skinSelect.innerHTML = '';
    Skins.list().forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.key;
      opt.textContent = s.label;
      skinSelect.appendChild(opt);
    });
    skinSelect.value = Skins.currentKey();
  }

  skinSelect.addEventListener('change', () => {
    Skins.set(skinSelect.value);
    // Si hay un loop de rAF corriendo (partida en curso) el próximo frame
    // ya usa la skin nueva. Si no (pausa / game over), forzamos un redraw.
    if (!Game.isPlaying()) Game.redraw();
    skinSelect.blur();
  });

  levelInput.addEventListener('change', () => {
    // Blur PRIMERO: updateHUD() (dentro de Game.setLevel) solo reescribe
    // el valor del input si no tiene el foco, para no pisar lo que el
    // usuario está escribiendo. Si no hiciéramos blur antes, un valor
    // fuera de rango (p. ej. 20) se quedaría mostrado tal cual en vez de
    // reflejar el clamp a 15 hasta el próximo lock de pieza.
    levelInput.blur();
    Game.setLevel(levelInput.value);
  });

  resetBtn.addEventListener('click', () => {
    if (confirm('¿Borrar todos los records guardados?')) {
      Records.reset();
      renderRecords(null);
    }
  });

  populateSkinSelect();
  renderRecords(null);

  return { renderRecords };
})();
