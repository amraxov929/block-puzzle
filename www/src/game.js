import { Board } from './board.js';
import { pieceBounds } from './pieces.js';
import { generateTray } from './pieceGenerator.js';
import { drawDynamic, renderBoardLayer, traySlotRect } from './renderer.js';
import { getActiveTheme } from './themes.js';
import {
  BOARD_SIZE, CELL, BOARD_X, BOARD_Y, DRAG_LIFT_Y, HIGH_SCORE_KEY, SAVE_KEY,
  CLEAR_DURATION, PARTICLES_PER_CELL, COMBO_MULTIPLIER_STEP, FLOATING_TEXT_LIFE,
  PLACE_POP_DURATION, FIREWORK_COLORS, FIREWORK_PARTICLE_COUNT,
} from './config.js';

const LINE_CLEAR_BONUS = 10;

export class Game {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.boardLayerCanvas = document.createElement('canvas');
    this.boardLayerCanvas.width = canvas.width;
    this.boardLayerCanvas.height = canvas.height;
    this.boardLayerCtx = this.boardLayerCanvas.getContext('2d');
    this.callbacks = callbacks || {};
    this.theme = getActiveTheme();
    this.board = new Board(BOARD_SIZE);
    this.tray = generateTray(this.board, 3);
    this.score = 0;
    this.best = Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
    this.drag = null;
    this.gameOver = false;
    this.clearing = [];
    this.particles = [];
    this.floatingTexts = [];
    this.placing = [];
    this.combo = 0;
    this.animRunning = false;
    this.resumedFromSave = this.tryResumeSavedState();

    this.updateBoardLayer();
    this.render();
    this.notifyScore();
  }

  updateBoardLayer() {
    const poppingKeys = new Set(this.placing.map((p) => `${p.row},${p.col}`));
    renderBoardLayer(this.boardLayerCtx, this.board, poppingKeys, this.theme);
  }

  render() {
    drawDynamic(this.ctx, this.boardLayerCanvas, {
      board: this.board,
      tray: this.tray,
      drag: this.drag,
      clearing: this.clearing,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      placing: this.placing,
      themeKey: this.theme.key,
    });
  }

  saveState() {
    if (this.gameOver) return;
    const payload = JSON.stringify({
      grid: this.board.grid,
      tray: this.tray,
      score: this.score,
      combo: this.combo,
    });
    localStorage.setItem(SAVE_KEY, payload);
  }

  clearSavedState() {
    localStorage.removeItem(SAVE_KEY);
  }

  tryResumeSavedState() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    try {
      const saved = JSON.parse(raw);
      if (!saved || !saved.grid || !saved.tray) return false;
      this.board.grid = saved.grid;
      this.tray = saved.tray;
      this.score = saved.score || 0;
      this.combo = saved.combo || 0;
      return true;
    } catch (e) {
      return false;
    }
  }

  notifyScore() {
    if (this.callbacks.onScoreChange) {
      this.callbacks.onScoreChange(this.score, this.best);
    }
  }

  pointToCanvas(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  hitTestTray(x, y) {
    for (let i = 0; i < this.tray.length; i++) {
      if (!this.tray[i]) continue;
      const slot = traySlotRect(i);
      if (x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h) {
        return i;
      }
    }
    return -1;
  }

  computeGhost(piece, pointerX, pointerY) {
    const { rows, cols } = pieceBounds(piece.cells);
    const anchorX = pointerX - (cols * CELL) / 2;
    const anchorY = pointerY - (rows * CELL) / 2;
    const startCol = Math.round((anchorX - BOARD_X) / CELL);
    const startRow = Math.round((anchorY - BOARD_Y) / CELL);
    const valid = this.board.canPlace(piece.cells, startRow, startCol);
    let willClear = { rows: [], cols: [] };
    if (valid) {
      const trial = this.board.clone();
      trial.place(piece.cells, startRow, startCol, '#tmp');
      willClear = trial.findFullLines();
    }
    return {
      cells: piece.cells, startRow, startCol, valid, willClear,
    };
  }

  startDrag(clientX, clientY) {
    if (this.gameOver) return;
    const { x, y } = this.pointToCanvas(clientX, clientY);
    const trayIndex = this.hitTestTray(x, y);
    if (trayIndex === -1) return;
    const piece = this.tray[trayIndex];
    this.drag = {
      trayIndex,
      piece,
      pointerX: x,
      pointerY: y - DRAG_LIFT_Y,
      ghost: this.computeGhost(piece, x, y - DRAG_LIFT_Y),
    };
    this.render();
  }

  updateDrag(clientX, clientY) {
    if (!this.drag) return;
    const { x, y } = this.pointToCanvas(clientX, clientY);
    this.drag.pointerX = x;
    this.drag.pointerY = y - DRAG_LIFT_Y;
    this.drag.ghost = this.computeGhost(this.drag.piece, this.drag.pointerX, this.drag.pointerY);
    this.render();
  }

  endDrag() {
    if (!this.drag) return;
    const { piece, trayIndex, ghost } = this.drag;
    if (ghost.valid) {
      this.board.place(piece.cells, ghost.startRow, ghost.startCol, piece.color);
      this.spawnPlacingEffects(piece.cells, ghost.startRow, ghost.startCol, piece.color);
      this.updateBoardLayer();
      this.score += piece.cells.length;
      this.resolveLines();
      this.tray[trayIndex] = null;
      if (this.tray.every((slot) => !slot)) {
        this.tray = generateTray(this.board, 3);
      }
    }
    this.drag = null;
    this.notifyScore();
    this.render();
    this.checkGameOver();
    this.saveState();
  }

  resolveLines() {
    const { rows, cols } = this.board.findFullLines();
    const cleared = rows.length + cols.length;
    if (cleared === 0) {
      this.combo = 0;
      return;
    }
    this.combo += 1;
    const multiplier = 1 + (this.combo - 1) * COMBO_MULTIPLIER_STEP;
    const points = Math.round(cleared * LINE_CLEAR_BONUS * multiplier);

    this.spawnClearEffects(rows, cols);
    this.spawnFirework();
    this.spawnScorePopup(points, this.combo);
    this.board.clearLines(rows, cols);
    this.updateBoardLayer();
    this.score += points;
  }

  spawnFirework() {
    const now = performance.now();
    const cx = BOARD_X + (BOARD_SIZE * CELL) / 2;
    const cy = BOARD_Y + (BOARD_SIZE * CELL) / 2;
    for (let i = 0; i < FIREWORK_PARTICLE_COUNT; i++) {
      const angle = (Math.PI * 2 * i) / FIREWORK_PARTICLE_COUNT + (Math.random() - 0.5) * 0.4;
      const speed = 90 + Math.random() * 90;
      const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      this.particles.push({
        x0: cx,
        y0: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        color,
        size: 2.5 + Math.random() * 2,
        createdAt: now,
        life: 550 + Math.random() * 300,
      });
    }
    this.startAnimationLoop();
  }

  spawnScorePopup(points, combo) {
    const now = performance.now();
    this.floatingTexts.push({
      lines: combo > 1 ? [`+${points}`, `KOMBO x${combo}`] : [`+${points}`],
      x: BOARD_X + (BOARD_SIZE * CELL) / 2,
      y: BOARD_Y + (BOARD_SIZE * CELL) / 2,
      createdAt: now,
      life: FLOATING_TEXT_LIFE,
    });
    this.startAnimationLoop();
  }

  spawnPlacingEffects(cells, startRow, startCol, color) {
    const now = performance.now();
    cells.forEach(([dr, dc]) => {
      this.placing.push({
        row: startRow + dr, col: startCol + dc, color, start: now, duration: PLACE_POP_DURATION,
      });
    });
    this.startAnimationLoop();
  }

  spawnClearEffects(rows, cols) {
    const now = performance.now();
    const cells = new Set();
    rows.forEach((r) => { for (let c = 0; c < this.board.size; c++) cells.add(`${r},${c}`); });
    cols.forEach((c) => { for (let r = 0; r < this.board.size; r++) cells.add(`${r},${c}`); });

    cells.forEach((key) => {
      const [r, c] = key.split(',').map(Number);
      const color = this.board.grid[r][c];
      if (!color) return;
      this.clearing.push({ row: r, col: c, color, start: now, duration: CLEAR_DURATION });
      this.spawnParticles(r, c, color, now);
    });

    this.startAnimationLoop();
  }

  spawnParticles(row, col, color, now) {
    const cx = BOARD_X + col * CELL + CELL / 2;
    const cy = BOARD_Y + row * CELL + CELL / 2;
    for (let i = 0; i < PARTICLES_PER_CELL; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 140;
      this.particles.push({
        x0: cx,
        y0: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        color,
        size: 2 + Math.random() * 2.5,
        createdAt: now,
        life: 500 + Math.random() * 400,
      });
    }
  }

  startAnimationLoop() {
    if (this.animRunning) return;
    this.animRunning = true;
    const tick = () => {
      const now = performance.now();
      this.clearing = this.clearing.filter((cl) => now - cl.start < cl.duration);
      this.particles = this.particles.filter((p) => now - p.createdAt < p.life);
      this.floatingTexts = this.floatingTexts.filter((t) => now - t.createdAt < t.life);
      const placingBefore = this.placing.length;
      this.placing = this.placing.filter((p) => now - p.start < p.duration);
      if (this.placing.length !== placingBefore) this.updateBoardLayer();
      this.render();
      if (this.clearing.length || this.particles.length || this.floatingTexts.length || this.placing.length) {
        requestAnimationFrame(tick);
      } else {
        this.animRunning = false;
      }
    };
    requestAnimationFrame(tick);
  }

  checkGameOver() {
    const anyFits = this.tray.some((piece) => piece && this.board.canPlaceAnywhere(piece.cells));
    if (!anyFits) {
      this.gameOver = true;
      this.clearSavedState();
      if (this.score > this.best) {
        this.best = this.score;
        localStorage.setItem(HIGH_SCORE_KEY, String(this.best));
      }
      this.notifyScore();
      if (this.callbacks.onGameOver) this.callbacks.onGameOver(this.score);
    }
  }

  restart() {
    this.clearSavedState();
    this.theme = getActiveTheme();
    this.board = new Board(BOARD_SIZE);
    this.tray = generateTray(this.board, 3);
    this.score = 0;
    this.drag = null;
    this.gameOver = false;
    this.clearing = [];
    this.particles = [];
    this.floatingTexts = [];
    this.placing = [];
    this.combo = 0;
    this.resumedFromSave = false;
    this.updateBoardLayer();
    this.notifyScore();
    this.render();
  }
}

export function hasSavedGame() {
  return !!localStorage.getItem(SAVE_KEY);
}
