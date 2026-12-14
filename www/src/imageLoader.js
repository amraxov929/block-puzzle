import { THEMES } from './themes.js';

const BAKE_SIZE = 160;
const RADIUS = BAKE_SIZE * 0.22;

const bakedCache = {};

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bake(img) {
  const canvas = document.createElement('canvas');
  canvas.width = BAKE_SIZE;
  canvas.height = BAKE_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  roundRectPath(ctx, 0, 0, BAKE_SIZE, BAKE_SIZE, RADIUS);
  ctx.clip();
  const cropMargin = img.width * 0.09;
  const srcSize = img.width - cropMargin * 2;
  ctx.drawImage(img, cropMargin, cropMargin, srcSize, srcSize, 0, 0, BAKE_SIZE, BAKE_SIZE);
  ctx.restore();
  return canvas;
}

export function preloadImages() {
  const entries = Object.entries(THEMES);
  const promises = entries.map(([key, theme]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      bakedCache[key] = bake(img);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = theme.image;
  }));
  return Promise.all(promises);
}

export function getThemeBlockImage(key) {
  return bakedCache[key];
}
