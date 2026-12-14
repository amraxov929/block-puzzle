import { SHAPES, normalize } from './pieces.js';
import { getActiveTheme } from './themes.js';

function countFits(board, cells) {
  let fits = 0;
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      if (board.canPlace(cells, r, c)) fits++;
    }
  }
  return fits;
}

function bestClearPotential(board, cells) {
  let best = 0;
  for (let r = 0; r < board.size; r++) {
    for (let c = 0; c < board.size; c++) {
      if (!board.canPlace(cells, r, c)) continue;
      const trial = board.clone();
      trial.place(cells, r, c, '#tmp');
      const { rows, cols } = trial.findFullLines();
      const lines = rows.length + cols.length;
      if (lines > best) best = lines;
    }
  }
  return best;
}

function weightedPick(candidates) {
  const total = candidates.reduce((sum, cand) => sum + cand.weight, 0);
  let roll = Math.random() * total;
  for (const cand of candidates) {
    roll -= cand.weight;
    if (roll <= 0) return cand;
  }
  return candidates[candidates.length - 1];
}

export function generatePiece(board) {
  const keys = Object.keys(SHAPES);
  const placeable = keys
    .map((key) => ({ key, cells: normalize(SHAPES[key]), fits: countFits(board, normalize(SHAPES[key])) }))
    .filter((cand) => cand.fits > 0);

  const pool = placeable.length > 0 ? placeable : [{ key: 'single', cells: [[0, 0]], fits: 1 }];

  const weighted = pool.map((cand) => {
    const clearPotential = bestClearPotential(board, cand.cells);
    const weight = 1 + cand.fits * 0.4 + clearPotential * 10;
    return { ...cand, weight };
  });

  const chosen = weightedPick(weighted);
  const { accentColor } = getActiveTheme();
  const color = accentColor;
  const seed = Math.floor(Math.random() * 1000);
  return {
    key: chosen.key, cells: chosen.cells, color, seed,
  };
}

export function generateTray(board, count = 3) {
  return Array.from({ length: count }, () => generatePiece(board));
}
