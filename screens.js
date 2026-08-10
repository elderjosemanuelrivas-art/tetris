'use strict';

// Gestiona las 3 pantallas de overlay (inicio, pausa, game over) y su
// navegación. Controla a game.js a través de la API `window.Game`
// (start/pause/resume/restart) sin tocar sus variables internas.

const Screens = (function () {
  const STORAGE_LEVEL_KEY = 'tetris-start-level';

  const screenStart = document.getElementById('screen-start');
  const screenPause = document.getElementById('screen-pause');
  const screenGameOver = document.getElementById('screen-gameover');

  const startLevelInput = document.getElementById('start-level-input');
  const startSkinSelect = document.getElementById('start-skin-select');
  const startPlayBtn = document.getElementById('start-play-btn');
  const startResetBtn = document.getElementById('start-reset-records-btn');
  const startRecordsList = document.getElementById('start-records-list');
  const startBestCombo = document.getElementById('start-best-combo');
  const startMaxLines = document.getElementById('start-max-lines');

  const pauseMenuView = document.getElementById('pause-menu-view');
  const pauseControlsView = document.getElementById('pause-controls-view');
  const pauseResumeBtn = document.getElementById('pause-resume-btn');
  const pauseRestartBtn = document.getElementById('pause-restart-btn');
  const pauseControlsBtn = document.getElementById('pause-controls-btn');
  const pauseControlsBackBtn = document.getElementById('pause-controls-back-btn');
  const pauseLevelInput = document.getElementById('pause-level-input');

  const goScore = document.getElementById('gameover-score');
  const goLines = document.getElementById('gameover-lines');
  const goLevel = document.getElementById('gameover-level');
  const goCombo = document.getElementById('gameover-combo');
  const goForm = document.getElementById('gameover-name-form');
  const goNameInput = document.getElementById('gameover-name-input');
  const goSaveBtn = document.getElementById('gameover-save-btn');
  const goRecordsList = document.getElementById('gameover-records-list');
  const goHomeBtn = document.getElementById('gameover-home-btn');

  let pendingLevel = readStartLevel();
  let pauseIndex = 0;
  let lastResult = null;

  function readStartLevel() {
    try {
      const v = parseInt(localStorage.getItem(STORAGE_LEVEL_KEY), 10);
      return Number.isFinite(v) && v >= 1 && v <= 15 ? v : 1;
    } catch (e) {
      return 1;
    }
  }

  function storeStartLevel(v) {
    try { localStorage.setItem(STORAGE_LEVEL_KEY, String(v)); } catch (e) {}
  }

  function clampLevel(v) {
    const n = parseInt(v, 10);
    if (!Number.isFinite(n)) return 1;
    return Math.min(15, Math.max(1, n));
  }

  function hideAll() {
    screenStart.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenGameOver.classList.add('hidden');
  }

  function renderRecordsInto(listEl, bestComboEl, maxLinesEl, highlightEntry) {
    const data = Records.getAll();
    listEl.innerHTML = '';
    if (!data.top.length) {
      const li = document.createElement('li');
      li.className = 'record-empty';
      li.textContent = 'Sin puntuaciones todavía';
      listEl.appendChild(li);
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
        listEl.appendChild(li);
      });
    }
    if (bestComboEl) bestComboEl.textContent = data.bestCombo;
    if (maxLinesEl) maxLinesEl.textContent = data.maxLines;
  }

  function populateSkinSelect() {
    startSkinSelect.innerHTML = '';
    Skins.list().forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.key;
      opt.textContent = s.label;
      startSkinSelect.appendChild(opt);
    });
    startSkinSelect.value = Skins.currentKey();
  }

  // --- Pantalla de inicio ---

  function showStart() {
    hideAll();
    startLevelInput.value = pendingLevel;
    populateSkinSelect();
    renderRecordsInto(startRecordsList, startBestCombo, startMaxLines, null);
    screenStart.classList.remove('hidden');
  }

  startPlayBtn.addEventListener('click', () => {
    pendingLevel = clampLevel(startLevelInput.value);
    storeStartLevel(pendingLevel);
    screenStart.classList.add('hidden');
    Game.start(pendingLevel);
  });

  startLevelInput.addEventListener('change', () => {
    pendingLevel = clampLevel(startLevelInput.value);
    storeStartLevel(pendingLevel);
  });

  startSkinSelect.addEventListener('change', () => {
    Skins.set(startSkinSelect.value);
  });

  startResetBtn.addEventListener('click', () => {
    if (confirm('¿Borrar todos los records guardados?')) {
      Records.reset();
      renderRecordsInto(startRecordsList, startBestCombo, startMaxLines, null);
    }
  });

  // --- Menú de pausa ---

  const pauseItems = () => Array.from(pauseMenuView.querySelectorAll('.menu-item'));

  function highlightPauseItem() {
    pauseItems().forEach((el, i) => el.classList.toggle('menu-item-active', i === pauseIndex));
  }

  function openPause() {
    hideAll();
    pauseControlsView.classList.add('hidden');
    pauseMenuView.classList.remove('hidden');
    pauseLevelInput.value = pendingLevel;
    pauseIndex = 0;
    highlightPauseItem();
    screenPause.classList.remove('hidden');
  }

  function closePauseAndResume() {
    screenPause.classList.add('hidden');
    Game.resume();
  }

  pauseResumeBtn.addEventListener('click', closePauseAndResume);

  pauseRestartBtn.addEventListener('click', () => {
    pendingLevel = clampLevel(pauseLevelInput.value);
    storeStartLevel(pendingLevel);
    screenPause.classList.add('hidden');
    Game.start(pendingLevel);
  });

  pauseControlsBtn.addEventListener('click', () => {
    pauseMenuView.classList.add('hidden');
    pauseControlsView.classList.remove('hidden');
  });

  pauseControlsBackBtn.addEventListener('click', () => {
    pauseControlsView.classList.add('hidden');
    pauseMenuView.classList.remove('hidden');
  });

  pauseLevelInput.addEventListener('change', () => {
    pendingLevel = clampLevel(pauseLevelInput.value);
    storeStartLevel(pendingLevel);
  });

  // --- Game over ---

  function showGameOver(result) {
    hideAll();
    lastResult = result;
    goScore.textContent = result.score.toLocaleString();
    goLines.textContent = result.lines;
    goLevel.textContent = result.level;
    goCombo.textContent = result.maxCombo;

    const qualifies = Records.qualifies(result.score);
    goForm.classList.toggle('hidden', !qualifies);
    if (qualifies) goNameInput.value = '';
    renderRecordsInto(goRecordsList, null, null, null);
    screenGameOver.classList.remove('hidden');
  }

  function saveScore() {
    if (!lastResult) return;
    const name = (goNameInput.value || '').trim().slice(0, 12) || 'Jugador';
    const entry = {
      name,
      score: lastResult.score,
      lines: lastResult.lines,
      level: lastResult.level,
      combo: lastResult.maxCombo,
    };
    Records.add(entry);
    goForm.classList.add('hidden');
    renderRecordsInto(goRecordsList, null, null, entry);
  }

  goSaveBtn.addEventListener('click', saveScore);
  goNameInput.addEventListener('keydown', e => {
    if (e.code === 'Enter') saveScore();
  });

  goHomeBtn.addEventListener('click', showStart);

  // --- Teclado: toggle de pausa + navegación del menú ---
  // Este es el ÚNICO listener que reacciona a P/Escape (game.js ignora
  // esas teclas por completo). Si el toggle estuviera repartido entre dos
  // listeners de document, un mismo keydown podría abrir Y cerrar el menú
  // en el mismo evento. game.js también ignora todas las demás teclas
  // mientras gameState !== 'playing', así que mientras el menú de pausa
  // está abierto, este es el único código que reacciona al teclado.

  document.addEventListener('keydown', e => {
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (screenPause.classList.contains('hidden')) {
        // Solo abrir el menú si hay una partida en curso.
        if (window.Game && Game.isPlaying()) {
          e.preventDefault();
          Game.pause();
          openPause();
        }
        return;
      }
      e.preventDefault();
      if (!pauseControlsView.classList.contains('hidden')) {
        pauseControlsBackBtn.click();
      } else {
        closePauseAndResume();
      }
      return;
    }

    if (screenPause.classList.contains('hidden')) return;

    if (pauseControlsView.classList.contains('hidden')) {
      const items = pauseItems();
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        pauseIndex = (pauseIndex + 1) % items.length;
        highlightPauseItem();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        pauseIndex = (pauseIndex - 1 + items.length) % items.length;
        highlightPauseItem();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        items[pauseIndex].click();
      }
    }
  });

  return { showStart, openPause, showGameOver };
})();

Screens.showStart();
