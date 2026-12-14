import {
  BOARD_SIZE, CELL, BOARD_X, BOARD_Y,
  TRAY_Y, TRAY_H, TRAY_CELL, CANVAS_W, PARTICLE_GRAVITY,
} from './config.js';
import { pieceBounds } from './pieces.js';
import { getThemeBlockImage } from './imageLoader.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lighten(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const lr = Math.max(0, Math.min(255, Math.round(r + (255 - r) * amount)));
  const lg = Math.max(0, Math.min(255, Math.round(g + (255 - g) * amount)));
  const lb = Math.max(0, Math.min(255, Math.round(b + (255 - b) * amount)));
  return `rgb(${lr},${lg},${lb})`;
}

function drawCellImage(ctx, x, y, size, themeKey, alpha = 1) {
  const image = getThemeBlockImage(themeKey);
  ctx.globalAlpha = alpha;
  const inset = 2;
  const s = size - inset * 2;
  const cx = x + inset;
  const cy = y + inset;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  if (image) {
    ctx.drawImage(image, cx, cy, s, s);
  } else {
    ctx.fillStyle = '#666';
    roundRect(ctx, cx, cy, s, s, s * 0.22);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawBoardBackground(ctx, theme) {
  ctx.fillStyle = theme.boardBg;
  roundRect(ctx, BOARD_X - 6, BOARD_Y - 6, BOARD_SIZE * CELL + 12, BOARD_SIZE * CELL + 12, 10);
  ctx.fill();
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const base = (r + c) % 2 === 0 ? theme.cellEven : theme.cellOdd;
      const x = BOARD_X + c * CELL;
      const y = BOARD_Y + r * CELL;
      const grad = ctx.createLinearGradient(x, y, x, y + CELL);
      grad.addColorStop(0, lighten(base, -0.08));
      grad.addColorStop(1, lighten(base, 0.05));
      ctx.fillStyle = grad;
      roundRect(ctx, x + 1, y + 1, CELL - 2, CELL - 2, 6);
      ctx.fill();
    }
  }
}

function drawPlacedCells(ctx, board, poppingKeys, themeKey) {
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      const filled = board.grid[r][c];
      if (filled && !poppingKeys.has(`${r},${c}`)) {
        drawCellImage(ctx, BOARD_X + c * CELL, BOARD_Y + r * CELL, CELL, themeKey);
      }
    }
  }
}

function popScale(progress) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = progress - 1;
  return 1 + c3 * t * t * t + c1 * t * t;
}

function drawPlacingCells(ctx, placing, now, themeKey) {
  const image = getThemeBlockImage(themeKey);
  placing.forEach((p) => {
    const progress = Math.min(1, (now - p.start) / p.duration);
    const scale = Math.max(0, popScale(progress));
    const cx = BOARD_X + p.col * CELL + CELL / 2;
    const cy = BOARD_Y + p.row * CELL + CELL / 2;
    const size = (CELL - 4) * scale;
    if (size <= 0 || !image) return;
    ctx.drawImage(image, cx - size / 2, cy - size / 2, size, size);
  });
}

function drawClearPreview(ctx, ghost) {
  if (!ghost.valid || !ghost.willClear) return;
  const { rows, cols } = ghost.willClear;
  if (!rows.length && !cols.length) return;
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#ffee58';
  rows.forEach((r) => {
    roundRect(ctx, BOARD_X, BOARD_Y + r * CELL, BOARD_SIZE * CELL, CELL, 4);
    ctx.fill();
  });
  cols.forEach((c) => {
    roundRect(ctx, BOARD_X + c * CELL, BOARD_Y, CELL, BOARD_SIZE * CELL, 4);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawGhost(ctx, ghost) {
  const { cells, startRow, startCol, valid } = ghost;
  const color = valid ? 'rgba(102,187,106,0.55)' : 'rgba(255,82,82,0.55)';
  cells.forEach(([dr, dc]) => {
    const r = startRow + dr;
    const c = startCol + dc;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
    const x = BOARD_X + c * CELL;
    const y = BOARD_Y + r * CELL;
    ctx.fillStyle = color;
    roundRect(ctx, x + 2, y + 2, CELL - 4, CELL - 4, 5);
    ctx.fill();
  });
}

function drawClearingCells(ctx, clearing, board, now, themeKey) {
  const image = getThemeBlockImage(themeKey);
  clearing.forEach((cl) => {
    if (board.grid[cl.row][cl.col]) return;
    const progress = Math.min(1, (now - cl.start) / cl.duration);
    const scale = Math.max(0, 1 - progress);
    const alpha = Math.max(0, 1 - progress);
    if (alpha <= 0 || !image) return;
    const cx = BOARD_X + cl.col * CELL + CELL / 2;
    const cy = BOARD_Y + cl.row * CELL + CELL / 2;
    const size = (CELL - 6) * scale;
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, cx - size / 2, cy - size / 2, size, size);
    ctx.globalAlpha = 1;
  });
}

function drawParticles(ctx, particles, now) {
  particles.forEach((p) => {
    const elapsed = now - p.createdAt;
    const alpha = Math.max(0, 1 - elapsed / p.life);
    if (alpha <= 0) return;
    const t = elapsed / 1000;
    const x = p.x0 + p.vx * t;
    const y = p.y0 + p.vy * t + 0.5 * PARTICLE_GRAVITY * t * t;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function drawFloatingTexts(ctx, texts, now) {
  texts.forEach((t) => {
    const elapsed = now - t.createdAt;
    const progress = Math.min(1, elapsed / t.life);
    const alpha = Math.max(0, 1 - progress);
    if (alpha <= 0) return;
    const riseY = t.y - progress * 40;
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px Segoe UI, sans-serif';
    ctx.fillStyle = '#ffee58';
    ctx.fillText(t.lines[0], t.x, riseY);
    if (t.lines[1]) {
      ctx.font = 'bold 15px Segoe UI, sans-serif';
      ctx.fillStyle = '#ff8a65';
      ctx.fillText(t.lines[1], t.x, riseY + 20);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'start';
  });
}

function traySlotRect(index) {
  const slotW = CANVAS_W / 3;
  return {
    x: index * slotW,
    y: TRAY_Y,
    w: slotW,
    h: TRAY_H,
  };
}

function drawTray(ctx, tray, dragIndex, themeKey) {
  tray.forEach((piece, index) => {
    if (!piece || index === dragIndex) return;
    const slot = traySlotRect(index);
    const { rows, cols } = pieceBounds(piece.cells);
    const offX = slot.x + slot.w / 2 - (cols * TRAY_CELL) / 2;
    const offY = slot.y + slot.h / 2 - (rows * TRAY_CELL) / 2;
    piece.cells.forEach(([dr, dc]) => {
      drawCellImage(ctx, offX + dc * TRAY_CELL, offY + dr * TRAY_CELL, TRAY_CELL, themeKey);
    });
  });
}

function drawDraggingPiece(ctx, drag, themeKey) {
  const { piece, pointerX, pointerY } = drag;
  const { rows, cols } = pieceBounds(piece.cells);
  const offX = pointerX - (cols * CELL) / 2;
  const offY = pointerY - (rows * CELL) / 2;
  piece.cells.forEach(([dr, dc]) => {
    drawCellImage(ctx, offX + dc * CELL, offY + dr * CELL, CELL, themeKey, 0.95);
  });
}

export function renderBoardLayer(ctx, board, poppingKeys, theme) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  drawBoardBackground(ctx, theme);
  drawPlacedCells(ctx, board, poppingKeys, theme.key);
}

export function drawDynamic(ctx, boardLayerCanvas, state) {
  const now = performance.now();
  const placing = state.placing || [];
  const themeKey = state.themeKey;

  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(boardLayerCanvas, 0, 0);
  if (placing.length) drawPlacingCells(ctx, placing, now, themeKey);
  if (state.clearing && state.clearing.length) drawClearingCells(ctx, state.clearing, state.board, now, themeKey);
  if (state.drag && state.drag.ghost) {
    drawClearPreview(ctx, state.drag.ghost);
    drawGhost(ctx, state.drag.ghost);
  }
  drawTray(ctx, state.tray, state.drag ? state.drag.trayIndex : -1, themeKey);
  if (state.drag) drawDraggingPiece(ctx, state.drag, themeKey);
  if (state.particles && state.particles.length) drawParticles(ctx, state.particles, now);
  if (state.floatingTexts && state.floatingTexts.length) drawFloatingTexts(ctx, state.floatingTexts, now);
}

export { traySlotRect };
