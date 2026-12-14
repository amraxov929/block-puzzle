export function bindInput(canvas, game) {
  let rafPending = false;
  let pendingPoint = null;

  const onDown = (e) => {
    e.preventDefault();
    const point = 'touches' in e ? e.touches[0] : e;
    game.startDrag(point.clientX, point.clientY);
  };
  const onMove = (e) => {
    if (!game.drag) return;
    e.preventDefault();
    const point = 'touches' in e ? e.touches[0] : e;
    pendingPoint = { x: point.clientX, y: point.clientY };
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        if (pendingPoint) game.updateDrag(pendingPoint.x, pendingPoint.y);
      });
    }
  };
  const onUp = (e) => {
    if (!game.drag) return;
    e.preventDefault();
    game.endDrag();
  };

  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);

  canvas.addEventListener('touchstart', onDown, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp, { passive: false });
}
