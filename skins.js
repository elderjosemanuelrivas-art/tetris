'use strict';

// Módulo de skins: cada skin define su propia paleta de colores y su propio
// estilo de dibujo del tablero (Retro / Neon / Pastel / Pixel art).
// game.js delega aquí TODO el renderizado de bloques, así el cambio de skin
// se aplica en el siguiente frame sin recargar la página.

const Skins = (function () {
  const KEY = 'tetris-skin';
  const GOLD = 8; // debe coincidir con el índice dorado usado en game.js

  const PALETTES = {
    retro: {
      label: 'Retro',
      boardBg: '#1a1a25',
      gridColor: '#22222e',
      colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#7986cb', '#ffb74d', '#ffd700'],
    },
    neon: {
      label: 'Neon',
      boardBg: '#050507',
      gridColor: '#131320',
      colors: [null, '#00e5ff', '#fff44f', '#e040fb', '#69f0ae', '#ff5252', '#536dfe', '#ffab40', '#fff176'],
    },
    pastel: {
      label: 'Pastel',
      boardBg: '#f6f1ec',
      gridColor: '#e6ddd3',
      colors: [null, '#a7d8de', '#f7e5a4', '#d9b8e0', '#b8dfc0', '#f2b7b1', '#b7c2ea', '#f6cfa0', '#f5e08a'],
    },
    pixel: {
      label: 'Pixel art',
      boardBg: '#101010',
      gridColor: '#1e1e1e',
      colors: [null, '#00b8d4', '#ffea00', '#aa00ff', '#00c853', '#d50000', '#2962ff', '#ff6d00', '#ffd600'],
    },
  };

  let name = 'retro';

  function readStored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function store(n) {
    try { localStorage.setItem(KEY, n); } catch (e) {}
  }

  const stored = readStored();
  if (stored && PALETTES[stored]) name = stored;

  function current() {
    return PALETTES[name];
  }

  function currentKey() {
    return name;
  }

  function set(n) {
    if (!PALETTES[n]) return;
    name = n;
    store(n);
  }

  function list() {
    return Object.keys(PALETTES).map(key => ({ key, label: PALETTES[key].label }));
  }

  // --- Estilos de dibujo ---

  function drawRetro(ctx, x, y, color, size, alpha, gold) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x * size + 1, y * size + 1, size - 2, 4);
    if (gold) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x * size + 1.5, y * size + 1.5, size - 3, size - 3);
    }
    ctx.globalAlpha = 1;
  }

  function drawNeon(ctx, x, y, color, size, alpha, gold) {
    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.shadowBlur = gold ? 20 : 12;
    ctx.shadowColor = color;
    ctx.fillStyle = '#0b0b12';
    ctx.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
    ctx.lineWidth = gold ? 3 : 2;
    ctx.strokeStyle = color;
    ctx.strokeRect(x * size + 2, y * size + 2, size - 4, size - 4);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawPastel(ctx, x, y, color, size, alpha, gold) {
    ctx.globalAlpha = alpha;
    const px = x * size + 1.5, py = y * size + 1.5, s = size - 3, r = 6;
    ctx.fillStyle = color;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(px, py, s, s, r);
      ctx.fill();
    } else {
      ctx.fillRect(px, py, s, s);
    }
    if (gold) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(px, py, s, s, r);
        ctx.stroke();
      } else {
        ctx.strokeRect(px, py, s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Aclara (amt > 0) u oscurece (amt < 0) un color hex "#rrggbb".
  function shade(color, amt) {
    const num = parseInt(color.slice(1), 16);
    let r = (num >> 16) + amt;
    let g = ((num >> 8) & 0xff) + amt;
    let b = (num & 0xff) + amt;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return `rgb(${r},${g},${b})`;
  }

  function drawPixel(ctx, x, y, color, size, alpha, gold) {
    ctx.globalAlpha = alpha;
    const px = x * size + 1, py = y * size + 1, s = size - 2;
    const bevel = Math.max(2, Math.floor(size / 8));
    ctx.fillStyle = color;
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = shade(color, 60);
    ctx.fillRect(px, py, s, bevel);
    ctx.fillRect(px, py, bevel, s);
    ctx.fillStyle = shade(color, -60);
    ctx.fillRect(px, py + s - bevel, s, bevel);
    ctx.fillRect(px + s - bevel, py, bevel, s);
    if (gold) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
    }
    ctx.globalAlpha = 1;
  }

  const DRAWERS = { retro: drawRetro, neon: drawNeon, pastel: drawPastel, pixel: drawPixel };

  function drawBlock(ctx, x, y, colorIndex, size, alpha) {
    if (!colorIndex) return;
    const skin = current();
    const color = skin.colors[colorIndex];
    const gold = colorIndex === GOLD;
    DRAWERS[name](ctx, x, y, color, size, alpha ?? 1, gold);
  }

  return { current, currentKey, set, list, drawBlock, GOLD };
})();
