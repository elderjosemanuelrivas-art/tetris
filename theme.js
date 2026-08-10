// Selector de tema claro/oscuro para la página. No toca nada del juego
// (game.js): solo cambia variables CSS del "chrome" alrededor del tablero.

(function () {
  var KEY = 'tetris-theme';
  var root = document.documentElement;
  var themeBtn = document.getElementById('theme-btn');

  function readStored() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }

  function store(theme) {
    try {
      localStorage.setItem(KEY, theme);
    } catch (e) {}
  }

  function updateIcon(theme) {
    if (!themeBtn) return;
    themeBtn.textContent = theme === 'light' ? '☀️' : '🌙';
  }

  function apply(theme, persist) {
    root.dataset.theme = theme;
    updateIcon(theme);
    if (persist) store(theme);
  }

  // El script inline del <head> ya fijó root.dataset.theme antes de pintar.
  updateIcon(root.dataset.theme || 'dark');

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'light' ? 'dark' : 'light';
      apply(next, true);
      // El juego escucha keydown en document (Space = caída rápida, etc.).
      // Quitar el foco evita que el botón intercepte esas teclas mientras se juega.
      themeBtn.blur();
    });
  }

  // Si el usuario nunca eligió manualmente, seguir la preferencia del sistema.
  if (!readStored() && window.matchMedia) {
    var media = matchMedia('(prefers-color-scheme: light)');
    var onChange = function (e) {
      if (readStored()) return;
      apply(e.matches ? 'light' : 'dark', false);
    };
    if (media.addEventListener) media.addEventListener('change', onChange);
    else if (media.addListener) media.addListener(onChange);
  }
})();
