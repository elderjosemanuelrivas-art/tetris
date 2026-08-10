'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const GOLD_CHANCE = 0.05; // 5% de probabilidad de que la pieza salga dorada
const LEVEL_KEY = 'tetris-start-level';

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
];

const LINE_SCORES = [0, 100, 300, 500, 800];
const COMBO_BASE = 50; // puntos extra por combo: COMBO_BASE × (combo − 1) × nivel

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelInput = document.getElementById('level');
const comboSection = document.getElementById('combo-section');
const comboEl = document.getElementById('combo');

// Estado del juego. `gameState`: 'playing' | 'paused' | 'gameover'.
let board, current, next, score, lines, level, startLevel, combo, maxCombo;
let gameState, lastTime, dropAccum, dropInterval, animId;

function speedForLevel(lvl) {
  return Math.max(100, 1000 - (lvl - 1) * 90);
}

function readStoredLevel() {
  try {
    const v = parseInt(localStorage.getItem(LEVEL_KEY), 10);
    return Number.isFinite(v) && v >= 1 && v <= 15 ? v : 1;
  } catch (e) {
    return 1;
  }
}

function storeLevel(v) {
  try { localStorage.setItem(LEVEL_KEY, String(v)); } catch (e) {}
}

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * 7) + 1;
  const golden = Math.random() < GOLD_CHANCE;
  const shape = PIECES[type].map(row => row.map(v => (v && golden ? Skins.GOLD : v)));
  return { type, golden, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    combo++;
    // El bonus de combo empieza en el 2º clear consecutivo (regla estándar).
    if (combo > 1) score += COMBO_BASE * (combo - 1) * level;
    if (combo > maxCombo) maxCombo = combo;
    level = startLevel + Math.floor(lines / 10);
    dropInterval = speedForLevel(level);
  } else {
    combo = 0;
  }
  updateHUD();
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  // El nivel vive en un <input> editable (panel.js escucha su evento
  // `change`), pero también sube solo cada 10 líneas, así que hay que
  // mantener su valor sincronizado desde aquí en cada actualización.
  if (document.activeElement !== levelInput) levelInput.value = level;
  if (comboSection) {
    if (combo >= 2) {
      comboSection.classList.remove('hidden');
      comboEl.textContent = combo;
    } else {
      comboSection.classList.add('hidden');
    }
  }
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  Skins.drawBlock(context, x, y, colorIndex, size, alpha);
}

function drawGrid() {
  const skin = Skins.current();
  ctx.strokeStyle = skin.gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  const skin = Skins.current();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = skin.boardBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // tablero
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost piece
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // pieza actual
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  const skin = Skins.current();
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  nextCtx.fillStyle = skin.boardBg;
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameState = 'gameover';
  cancelAnimationFrame(animId);
  Screens.showGameOver({ score, lines, level, maxCombo });
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece(); // puede llamar a endGame() y cambiar gameState
    }
  }
  draw();
  // endGame() ya cancela animId, pero ese frame ya se estaba ejecutando:
  // sin esta guarda, loop se reagenda igual y endGame() se re-dispara en
  // cada tick (borrando p. ej. el nombre que el jugador esté escribiendo).
  if (gameState !== 'playing') return;
  animId = requestAnimationFrame(loop);
}

// --- Máquina de estados / API pública para panel.js y screens.js ---

function startNewGame(lvl) {
  startLevel = Math.max(1, Math.min(15, lvl || 1));
  storeLevel(startLevel);
  board = createBoard();
  score = 0;
  lines = 0;
  level = startLevel;
  combo = 0;
  maxCombo = 0;
  dropInterval = speedForLevel(level);
  dropAccum = 0;
  next = randomPiece();
  spawn();
  updateHUD();
  draw();
  gameState = 'playing';
  lastTime = performance.now();
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

function pauseGame() {
  if (gameState !== 'playing') return;
  gameState = 'paused';
  cancelAnimationFrame(animId);
}

function resumeGame() {
  if (gameState !== 'paused') return;
  gameState = 'playing';
  lastTime = performance.now();
  animId = requestAnimationFrame(loop);
}

function restartGame() {
  startNewGame(startLevel);
}

// Cambia el nivel (y por tanto la velocidad) al instante, sin reiniciar la
// partida ni tocar la puntuación. Rebasa `startLevel` para que la subida
// automática cada 10 líneas (level = startLevel + floor(lines/10)) siga
// siendo coherente con el nuevo nivel elegido a mitad de partida.
function setLevel(n) {
  const lvl = Math.max(1, Math.min(15, Math.round(n) || 1));
  startLevel = lvl - Math.floor(lines / 10);
  level = lvl;
  dropInterval = speedForLevel(level);
  storeLevel(lvl);
  updateHUD();
}

// Redibuja con la skin actual sin avanzar el juego: necesario porque
// mientras está pausado o en game over no hay loop de rAF que recoja el
// cambio de skin en el siguiente frame.
function redraw() {
  draw();
  drawNext();
}

window.Game = {
  start: startNewGame,
  pause: pauseGame,
  resume: resumeGame,
  restart: restartGame,
  setLevel,
  redraw,
  isPlaying: () => gameState === 'playing',
};

document.addEventListener('keydown', e => {
  // Mientras el juego no está en curso (pausa o game over), game.js
  // ignora todas las teclas: screens.js es quien gestiona la navegación
  // de esos menús. Esto evita movimientos accidentales.
  // El toggle de pausa (P/Escape) también vive por completo en screens.js:
  // si estuviera aquí también, un mismo keydown abriría y cerraría el
  // menú en el mismo evento (dos listeners de document reaccionando a la
  // misma tecla).
  if (gameState !== 'playing') return;

  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

startNewGame(readStoredLevel());
