// Mouse + keyboard input: converts canvas pixels to board tiles and key commands.
import { COLS, ROWS, TILE, OX, OY } from './config.js';

export function canvasPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (canvas.width / r.width),
    y: (ev.clientY - r.top) * (canvas.height / r.height),
  };
}
export function tileAt(pos) {
  const x = Math.floor((pos.x - OX) / TILE), y = Math.floor((pos.y - OY) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}
export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', ev => handlers.onMove(canvasPos(canvas, ev)));
  canvas.addEventListener('click', ev => handlers.onClick(canvasPos(canvas, ev)));
  canvas.addEventListener('contextmenu', ev => { ev.preventDefault(); handlers.onRightClick(); });
  canvas.addEventListener('touchstart', ev => {
    ev.preventDefault();
    const t = ev.changedTouches[0];
    handlers.onMove(canvasPos(canvas, t));
    handlers.onClick(canvasPos(canvas, t));
  }, { passive: false });
  window.addEventListener('keydown', ev => {
    const k = ev.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
    handlers.onKey(k);
  });
}
// Arrow-key cursor movement over the board for keyboard-only play.
export function moveCursor(cursor, key) {
  const c = cursor ? { ...cursor } : { x: 5, y: 4 };
  if (key === 'arrowleft' || key === 'a') c.x = Math.max(0, c.x - 1);
  if (key === 'arrowright' || key === 'd') c.x = Math.min(COLS - 1, c.x + 1);
  if (key === 'arrowup' || key === 'w') c.y = Math.max(0, c.y - 1);
  if (key === 'arrowdown' || key === 's') c.y = Math.min(ROWS - 1, c.y + 1);
  return c;
}
export function tileCenterPx(x, y) {
  return { x: OX + x * TILE + TILE / 2, y: OY + y * TILE + TILE / 2 };
}
