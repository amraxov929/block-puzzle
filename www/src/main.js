import './migrateStorage.js';
import { Game, hasSavedGame } from './game.js';
import { bindInput } from './input.js';
import { getActiveTheme, setActiveTheme } from './themes.js';
import { preloadImages } from './imageLoader.js';

const canvas = document.getElementById('game');
const hud = document.getElementById('hud');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const overlay = document.getElementById('gameOverOverlay');
const finalScoreEl = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');
const menuBtn = document.getElementById('menuBtn');
const startScreen = document.getElementById('startScreen');
const startBestEl = document.getElementById('startBest');
const playBtn = document.getElementById('playBtn');
const themeButtons = document.querySelectorAll('.theme-swatch');
const themeBtn = document.getElementById('themeBtn');
const themeModal = document.getElementById('themeModal');
const closeThemeBtn = document.getElementById('closeThemeBtn');
const quitBtn = document.getElementById('quitBtn');
const inGameRestartBtn = document.getElementById('inGameRestartBtn');
const heroBlockEl = document.getElementById('heroBlock');
const startGlowEl = document.getElementById('startGlow');

playBtn.disabled = true;
playBtn.textContent = 'Yükleniyor...';

async function init() {
  await preloadImages();

  const game = new Game(canvas, {
    onScoreChange(score, best) {
      scoreEl.textContent = String(score);
      bestEl.textContent = String(best);
    },
    onGameOver(score) {
      finalScoreEl.textContent = String(score);
      overlay.classList.remove('hidden');
    },
  });

  bindInput(canvas, game);

  function refreshPlayButtonLabel() {
    playBtn.textContent = (!game.gameOver && hasSavedGame()) ? 'DEVAM ET' : 'OYNA';
  }

  function showStartScreen() {
    startBestEl.textContent = String(game.best);
    startScreen.classList.remove('hidden');
    hud.classList.add('hidden');
    canvas.classList.add('hidden');
    overlay.classList.add('hidden');
    themeModal.classList.add('hidden');
    themeBtn.classList.remove('hidden');
    quitBtn.classList.add('hidden');
    inGameRestartBtn.classList.add('hidden');
    refreshPlayButtonLabel();
  }

  function startGame() {
    if (game.gameOver) {
      game.restart();
    }
    startScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    canvas.classList.remove('hidden');
    themeBtn.classList.add('hidden');
    quitBtn.classList.remove('hidden');
    inGameRestartBtn.classList.remove('hidden');
  }

  function refreshThemeSelection() {
    const theme = getActiveTheme();
    themeButtons.forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.theme === theme.key);
    });
    heroBlockEl.style.backgroundImage = `url(${theme.image})`;
    startGlowEl.style.setProperty('--theme-glow', theme.accentColor);
    startGlowEl.style.background = `radial-gradient(circle, ${theme.accentColor} 0%, transparent 68%)`;
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveTheme(btn.dataset.theme);
      refreshThemeSelection();
    });
  });

  refreshThemeSelection();

  playBtn.disabled = false;
  refreshPlayButtonLabel();
  playBtn.addEventListener('click', startGame);

  restartBtn.addEventListener('click', () => {
    overlay.classList.add('hidden');
    game.restart();
  });

  menuBtn.addEventListener('click', () => {
    overlay.classList.add('hidden');
    showStartScreen();
  });

  quitBtn.addEventListener('click', () => {
    showStartScreen();
  });

  inGameRestartBtn.addEventListener('click', () => {
    game.restart();
  });

  themeBtn.addEventListener('click', () => {
    themeModal.classList.remove('hidden');
  });

  closeThemeBtn.addEventListener('click', () => {
    themeModal.classList.add('hidden');
  });

  themeModal.addEventListener('click', (e) => {
    if (e.target === themeModal) themeModal.classList.add('hidden');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.saveState();
  });

  showStartScreen();
}

init();
