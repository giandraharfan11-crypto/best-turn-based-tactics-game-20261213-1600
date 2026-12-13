// Canvas renderer: dusk swamp board, terrain, distinct unit silhouettes, range
// overlays, initiative sidebar, damage forecast, and all overlay screens.
import { COLS, ROWS, TILE, OX, OY, TERRAIN } from './config.js';
import { terrainAt } from './world.js';

export const W = 1280, H = 720;
const tileXY = (x, y) => [OX + x * TILE, OY + y * TILE];
const cx = x => OX + x * TILE + TILE / 2;
const cy = y => OY + y * TILE + TILE / 2;
function hash(x, y, k) { let n = (x * 374761393 + y * 668265263 + k * 1442695041) >>> 0; n = (n ^ (n >> 13)) * 1274126177 >>> 0; return ((n ^ (n >> 16)) >>> 0) / 4294967296; }

export function buttonRects() {
  return [
    { id: 'special', x: 852, y: 612, w: 128, h: 40, label: '★ JURUS' },
    { id: 'wait', x: 988, y: 612, w: 128, h: 40, label: '⏭ TUNGGU' },
    { id: 'undo', x: 1124, y: 612, w: 128, h: 40, label: '↩ URUNGKAN' },
    { id: 'help', x: 1136, y: 14, w: 54, h: 34, label: '? BANTU' },
    { id: 'mute', x: 1198, y: 14, w: 62, h: 34, label: '♪ SUARA' },
  ];
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size = 15, color = '#fff7e0', bold = false, align = 'left') {
  c.fillStyle = color; c.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}

function drawBackdrop(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b1d4e'); g.addColorStop(0.45, '#7a2e4d'); g.addColorStop(0.75, '#d96f32'); g.addColorStop(1, '#3a2a1e');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // setting sun + distant volcano silhouette
  const sun = c.createRadialGradient(1080, 120, 8, 1080, 120, 130);
  sun.addColorStop(0, 'rgba(255,214,120,0.95)'); sun.addColorStop(1, 'rgba(255,140,60,0)');
  c.fillStyle = sun; c.fillRect(920, 0, 340, 280);
  c.fillStyle = '#ffd678'; c.beginPath(); c.arc(1080, 120, 42, 0, 7); c.fill();
  c.fillStyle = 'rgba(40,22,54,0.85)';
  c.beginPath(); c.moveTo(0, 86); c.lineTo(180, 30); c.lineTo(330, 86); c.lineTo(560, 44); c.lineTo(760, 86); c.lineTo(W, 60); c.lineTo(W, 0); c.lineTo(0, 0); c.fill();
  // fireflies
  for (let i = 0; i < 42; i++) {
    const fx = hash(i, 3, 1) * W, fy = 90 + hash(i, 7, 2) * 600 + Math.sin(t / 900 + i) * 6;
    c.fillStyle = `rgba(255,230,140,${0.25 + 0.45 * Math.abs(Math.sin(t / 700 + i * 2))})`;
    c.beginPath(); c.arc(fx, fy, 2, 0, 7); c.fill();
  }
}

function drawTile(c, map, x, y, t) {
  const ch = map.rows[y][x], ter = TERRAIN[ch];
  const [px, py] = tileXY(x, y);
  c.fillStyle = (x + y) % 2 ? ter.color : ter.dark;
  c.fillRect(px, py, TILE, TILE);
  c.strokeStyle = 'rgba(20,26,18,0.35)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  const r1 = hash(x, y, 1), r2 = hash(x, y, 2), r3 = hash(x, y, 3);
  if (ch === 'F') { // mangrove canopy blobs + trunk
    c.fillStyle = '#5a4030'; c.fillRect(px + 30, py + 36, 6, 20);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = ['#2e6b3c', '#3f8a4e', '#57a75e', '#2e6b3c'][i];
      c.beginPath(); c.arc(px + 18 + hash(x, y, i + 4) * 32, py + 16 + hash(y, x, i + 8) * 24, 13 + hash(x, i, y) * 7, 0, 7); c.fill();
    }
  } else if (ch === 'W') {
    c.strokeStyle = 'rgba(210,240,255,0.65)'; c.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 18, off = Math.sin(t / 600 + x + i * 2) * 4;
      c.beginPath(); c.moveTo(px + 8 + off, wy); c.quadraticCurveTo(px + 24 + off, wy - 6, px + 40 + off, wy);
      c.quadraticCurveTo(px + 52 + off, wy + 5, px + 60 + off, wy); c.stroke();
    }
  } else if (ch === 'S') {
    c.fillStyle = 'rgba(190,230,210,0.35)';
    c.beginPath(); c.ellipse(px + 20 + r1 * 26, py + 22 + r2 * 24, 16, 7, 0, 0, 7); c.fill();
    c.strokeStyle = '#3f6b4a'; c.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) {
      const rx = px + 10 + hash(x, y, i + 20) * 46;
      c.beginPath(); c.moveTo(rx, py + 58); c.quadraticCurveTo(rx + 3, py + 36, rx + (hash(y, x, i) - 0.5) * 12, py + 24); c.stroke();
    }
  } else if (ch === 'H') {
    c.fillStyle = 'rgba(90,80,44,0.55)';
    c.beginPath(); c.moveTo(px + 8, py + 54); c.lineTo(px + 33, py + 16); c.lineTo(px + 58, py + 54); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,246,210,0.8)';
    c.beginPath(); c.moveTo(px + 26, py + 27); c.lineTo(px + 33, py + 16); c.lineTo(px + 40, py + 27); c.closePath(); c.fill();
  } else if (ch === 'T') {
    c.fillStyle = '#7a6a58'; c.fillRect(px + 6, py + 10, 54, 46);
    c.fillStyle = '#5e5142';
    for (let i = 0; i < 4; i++) c.fillRect(px + 6 + i * 15, py + 4, 9, 12);
    c.strokeStyle = 'rgba(40,32,24,0.6)'; c.lineWidth = 1.5;
    c.strokeRect(px + 6, py + 10, 54, 46);
    c.beginPath(); c.moveTo(px + 6, py + 26); c.lineTo(px + 60, py + 26); c.moveTo(px + 6, py + 42); c.lineTo(px + 60, py + 42); c.stroke();
    c.fillStyle = '#c0453e'; c.fillRect(px + 30, py - 2, 3, 18);
    c.beginPath(); c.moveTo(px + 33, py - 2); c.lineTo(px + 48, py + 3); c.lineTo(px + 33, py + 8); c.fill();
  } else if (ch === 'R') {
    c.fillStyle = 'rgba(90,70,44,0.35)';
    c.beginPath(); c.ellipse(px + 18 + r1 * 30, py + 18 + r2 * 30, 6, 3.5, r3 * 3, 0, 7); c.fill();
    c.beginPath(); c.ellipse(px + 14 + r2 * 34, py + 14 + r3 * 34, 4.5, 3, r1 * 3, 0, 7); c.fill();
  } else {
    c.strokeStyle = 'rgba(46,90,40,0.7)'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const gx = px + 10 + hash(x, y, i + 30) * 46, gy = py + 20 + hash(y, x, i + 40) * 36;
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 9); c.moveTo(gx, gy); c.lineTo(gx + 3, gy - 10); c.stroke();
    }
  }
}

// Distinct silhouette per class: spear, bow, cross-staff, horse, flame hat, brute bulk, crown.
function drawUnit(c, u, t, active, hovered) {
  const x = cx(u.px), y = cy(u.py);
  const bob = Math.sin(t / 420 + u.id * 1.7) * 1.6;
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(x, y + 24, 21, 7, 0, 0, 7); c.fill();
  if (active) {
    c.strokeStyle = '#ffe27a'; c.lineWidth = 3.5;
    c.beginPath(); c.ellipse(x, y + 23, 26 + Math.sin(t / 200) * 2.5, 10, 0, 0, 7); c.stroke();
    c.fillStyle = '#ffe27a';
    c.beginPath(); c.moveTo(x - 8, y - 46 + bob); c.lineTo(x + 8, y - 46 + bob); c.lineTo(x, y - 34 + bob); c.fill();
  }
  if (hovered) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 23, 25, 10, 0, 0, 7); c.stroke(); }
  const big = u.cls === 'brute' || u.cls === 'panglima';
  const s = big ? 1.22 : 1;
  c.save(); c.translate(x, y + bob); c.scale(s, s);
  if (u.flash > 0) { c.globalAlpha = 0.55 + 0.45 * Math.sin(t / 40); }
  // body cloak
  c.fillStyle = u.color;
  c.beginPath(); c.moveTo(-14, 22); c.quadraticCurveTo(-16, -6, -7, -14); c.lineTo(7, -14);
  c.quadraticCurveTo(16, -6, 14, 22); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(30,18,10,0.75)'; c.lineWidth = 2; c.stroke();
  // sash in side colour
  c.fillStyle = u.side === 'player' ? '#ffd94d' : '#2a2a3a';
  c.fillRect(-13, 4, 26, 6);
  // head + headband / hat
  c.fillStyle = '#f0c08a'; c.beginPath(); c.arc(0, -20, 9.5, 0, 7); c.fill();
  c.strokeStyle = 'rgba(30,18,10,0.6)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = u.side === 'player' ? '#c0392b' : '#33334a';
  c.fillRect(-10, -28, 20, 6);
  c.fillStyle = '#2a1c12';
  c.beginPath(); c.arc(-3.4, -19, 1.5, 0, 7); c.arc(3.4, -19, 1.5, 0, 7); c.fill();
  // class weapon / silhouette
  c.lineWidth = 3.2; c.lineCap = 'round';
  if (u.cls === 'tombak' || u.cls === 'rampok' || u.cls === 'panglima') {
    c.strokeStyle = '#7a5230'; c.beginPath(); c.moveTo(13, 20); c.lineTo(19, -30); c.stroke();
    c.fillStyle = '#dfe6ea'; c.beginPath(); c.moveTo(19, -42); c.lineTo(23, -28); c.lineTo(15, -28); c.fill();
    c.fillStyle = '#8a6a3a'; c.beginPath(); c.ellipse(-15, 2, 8, 13, 0, 0, 7); c.fill(); // shield
    c.strokeStyle = '#5e4626'; c.lineWidth = 2; c.stroke();
  } else if (u.cls === 'panah' || u.cls === 'liar') {
    c.strokeStyle = '#7a5230'; c.lineWidth = 3.4;
    c.beginPath(); c.arc(14, -4, 17, -1.25, 1.25); c.stroke();
    c.strokeStyle = '#f4ecd8'; c.lineWidth = 1.4;
    const bx = 14 + 17 * Math.cos(1.25);
    c.beginPath(); c.moveTo(bx, -4 - 17 * Math.sin(1.25)); c.lineTo(bx, -4 + 17 * Math.sin(1.25)); c.stroke();
    c.strokeStyle = '#dfe6ea'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(2, -4); c.lineTo(24, -4); c.stroke();
  } else if (u.cls === 'tabib') {
    c.strokeStyle = '#7a5230'; c.beginPath(); c.moveTo(14, 20); c.lineTo(14, -26); c.stroke();
    c.fillStyle = '#2e9e5b'; c.fillRect(9, -34, 10, 4); c.fillRect(12, -37, 4, 10);
    c.fillStyle = '#fff'; c.fillRect(-5, -8, 10, 3.4); c.fillRect(-1.7, -11.3, 3.4, 10);
  } else if (u.cls === 'kavaleri') {
    c.fillStyle = '#6e4a2e'; // horse body in front
    c.beginPath(); c.ellipse(2, 16, 19, 9, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(16, 12); c.lineTo(26, -2); c.lineTo(31, 1); c.lineTo(22, 14); c.fill();
    c.fillStyle = '#3a2818';
    c.fillRect(-14, 20, 4.5, 10); c.fillRect(12, 20, 4.5, 10);
    c.strokeStyle = '#3a2818'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(-16, 12); c.quadraticCurveTo(-24, 20, -21, 28); c.stroke();
    c.fillStyle = '#ffd94d'; c.beginPath(); c.arc(27, 0, 1.8, 0, 7); c.fill();
    c.strokeStyle = '#dfe6ea'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(12, -8); c.lineTo(24, -18); c.stroke(); // sabre
  } else if (u.cls === 'dukun' || u.cls === 'dukunR') {
    c.fillStyle = u.cls === 'dukun' ? '#5a2a8e' : '#2e5e2e'; // pointed hat
    c.beginPath(); c.moveTo(-12, -26); c.lineTo(3, -48); c.lineTo(13, -26); c.closePath(); c.fill();
    c.fillStyle = '#ffb347';
    const fl = 1 + Math.sin(t / 130 + u.id) * 0.18;
    c.beginPath(); c.ellipse(16, -14, 5 * fl, 8 * fl, 0, 0, 7); c.fill();
    c.fillStyle = '#fff3b0'; c.beginPath(); c.ellipse(16, -12, 2.6, 4.4 * fl, 0, 0, 7); c.fill();
  } else if (u.cls === 'brute') {
    c.strokeStyle = '#5a4030'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(15, 16); c.lineTo(22, -16); c.stroke();
    c.fillStyle = '#9aa4ac'; c.beginPath(); c.ellipse(23, -20, 7, 10, 0.4, 0, 7); c.fill();
  }
  if (u.cls === 'panglima') {
    c.fillStyle = '#ffd94d';
    c.beginPath(); c.moveTo(-11, -30); c.lineTo(-11, -40); c.lineTo(-5, -33); c.lineTo(0, -42);
    c.lineTo(5, -33); c.lineTo(11, -40); c.lineTo(11, -30); c.closePath(); c.fill();
  }
  c.restore();
  // HP bar + glyph tag
  const bw = 46, bx = x - bw / 2, by = y + 30;
  c.fillStyle = 'rgba(0,0,0,0.65)'; roundRect(c, bx - 1, by - 1, bw + 2, 9, 3); c.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = frac > 0.5 ? '#5fd35f' : frac > 0.25 ? '#ffb347' : '#ff5a4e';
  if (frac > 0) { roundRect(c, bx, by, bw * frac, 7, 3); c.fill(); }
  text(c, `${u.hp}`, x, by + 3.5, 9.5, '#ffffff', true, 'center');
  c.fillStyle = u.side === 'player' ? '#ffd94d' : '#ff8a7a';
  c.beginPath(); c.arc(x - 24, y - 26, 10, 0, 7); c.fill();
  c.strokeStyle = 'rgba(30,18,10,0.8)'; c.lineWidth = 1.6; c.stroke();
  text(c, u.glyph, x - 24, y - 25.5, 12, '#2a1c12', true, 'center');
  if (u.acted && u.alive) text(c, '✓', x + 24, y - 26, 15, '#bfe8bf', true, 'center');
}

function drawSidebar(c, G, t) {
  const x = 836, w = 420;
  c.fillStyle = 'rgba(24,16,34,0.88)'; roundRect(c, x, 62, w, 606, 14); c.fill();
  c.strokeStyle = 'rgba(255,205,110,0.55)'; c.lineWidth = 2; c.stroke();
  text(c, G.map.name, x + 16, 86, 19, '#ffd94d', true);
  text(c, `Ronde ${G.round}  •  Musuh tersisa: ${G.units.filter(u => u.alive && u.side === 'enemy').length}`, x + 16, 110, 14, '#ffe9c4');
  text(c, 'URUTAN GILIRAN ▸', x + 16, 136, 13, '#ffb37a', true);
  // initiative queue: portrait chips with HP, active enlarged/highlighted
  const order = G.order.filter(u => u.alive);
  order.slice(0, 13).forEach((u, i) => {
    const ix = x + 16 + i * 31, iy = 158;
    const isActive = G.active && u.id === G.active.id;
    c.fillStyle = u.side === 'player' ? '#3a5e2e' : '#6e2a2a';
    roundRect(c, ix, iy, 28, 40, 6); c.fill();
    if (isActive) { c.strokeStyle = '#ffe27a'; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = u.color; c.beginPath(); c.arc(ix + 14, iy + 13, 9, 0, 7); c.fill();
    text(c, u.glyph, ix + 14, iy + 13.5, 11, '#241608', true, 'center');
    text(c, `${u.hp}`, ix + 14, iy + 31, 10.5, u.acted ? '#9a9a8a' : '#ffffff', true, 'center');
    if (isActive) text(c, '▼', ix + 14, iy - 9, 12, '#ffe27a', true, 'center');
  });
  // active / hovered unit card
  const u = G.hoverUnit || G.active;
  let yy = 224;
  if (u) {
    c.fillStyle = 'rgba(255,240,210,0.10)'; roundRect(c, x + 14, yy, w - 28, 108, 10); c.fill();
    c.fillStyle = u.color; c.beginPath(); c.arc(x + 46, yy + 34, 22, 0, 7); c.fill();
    c.strokeStyle = '#ffd94d'; c.lineWidth = 2.5; c.stroke();
    text(c, u.glyph, x + 46, yy + 35, 22, '#241608', true, 'center');
    text(c, u.name + (u.side === 'player' ? '  (regumu)' : '  (musuh)'), x + 80, yy + 24, 18, '#ffffff', true);
    const ter = terrainAt(G.map, u.x, u.y);
    text(c, `HP ${u.hp}/${u.maxHp}  Gerak ${u.move}  Jarak ${u.minR}-${u.maxR}  Serang ${u.atk + u.buffAtk}  Tahan ${u.def}`, x + 80, yy + 48, 13.5, '#ffe9c4');
    text(c, `Medan: ${ter.name}${ter.def ? ` (perlindungan ${ter.def}%)` : ''}   Kecepatan ${u.spd}`, x + 80, yy + 70, 13.5, '#cfe3b8');
    if (u.side === 'player') {
      text(c, u.cooldown > 0 ? `Jurus ${u.special}: siap dalam ${u.cooldown} ronde` : `Jurus ★ ${u.special}: ${u.sdesc}`, x + 28, yy + 94, 13, u.cooldown > 0 ? '#b8a888' : '#ffd94d');
    }
    yy += 120;
  }
  // forecast / hint box
  c.fillStyle = 'rgba(90,30,30,0.55)'; roundRect(c, x + 14, yy, w - 28, 92, 10); c.fill();
  c.strokeStyle = 'rgba(255,150,110,0.6)'; c.lineWidth = 1.6; c.stroke();
  if (G.forecast && G.forecastTarget) {
    const f = G.forecast, d = G.forecastTarget;
    text(c, `RAMALAN SERANGAN → ${d.name}`, x + 28, yy + 20, 15, '#ffb37a', true);
    text(c, `Kena ${f.hit}%  •  Kerusakan ${f.dmg}${f.lethal ? '  ☠ MEMATIKAN' : ''}${f.flank ? '  •  kepung +15%' : ''}${f.cover ? `  •  lindung medan -${f.cover}%` : ''}`, x + 28, yy + 44, 14.5, '#ffffff');
    text(c, f.counter ? `Serangan balasan: kena ${f.counter.hit}%  •  kerusakan ${f.counter.dmg}` : 'Tanpa serangan balasan (di luar jarak musuh)', x + 28, yy + 68, 14, '#ffd9c4');
  } else {
    text(c, 'PANDUAN GILIRAN', x + 28, yy + 20, 15, '#ffb37a', true);
    const lines = G.mode === 'special'
      ? ['Pilih sasaran jurus (petak merah muda).', 'Klik kanan / Esc untuk batal.']
      : G.active && G.active.side === 'player'
        ? [`Giliran ${G.active.name}: klik petak biru untuk bergerak,`, 'lalu klik musuh merah untuk menyerang.', 'Arahkan kursor ke musuh = ramalan kerusakan.']
        : ['Musuh sedang bergerak…', 'Perhatikan urutan giliran di atas.'];
    lines.forEach((s, i) => text(c, s, x + 28, yy + 44 + i * 20, 14, '#fff2dc'));
  }
  yy += 104;
  // battle log
  text(c, 'CATATAN PERTEMPURAN', x + 16, yy + 8, 12.5, '#ffb37a', true);
  G.log.slice(-4).forEach((s, i) => text(c, '• ' + s, x + 16, yy + 30 + i * 19, 13, '#e8dcc4'));
  // buttons
  for (const b of buttonRects()) {
    if (b.y < 100) continue;
    const disabled = (b.id === 'special' && (!G.active || G.active.side !== 'player' || G.active.cooldown > 0)) ||
      (b.id === 'undo' && !G.undoState) ||
      (b.id === 'wait' && (!G.active || G.active.side !== 'player'));
    c.fillStyle = disabled ? 'rgba(90,80,70,0.7)' : (b.id === 'special' && G.mode === 'special' ? '#b06ce0' : '#8e4a26');
    roundRect(c, b.x, b.y, b.w, b.h, 9); c.fill();
    c.strokeStyle = disabled ? 'rgba(255,255,255,0.25)' : '#ffd94d'; c.lineWidth = 2; c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + b.h / 2, 15, disabled ? '#cbbfa8' : '#ffffff', true, 'center');
  }
}

function overlayPanel(c, w, h) {
  c.fillStyle = 'rgba(18,10,28,0.62)'; c.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  c.fillStyle = 'rgba(34,20,44,0.96)'; roundRect(c, x, y, w, h, 18); c.fill();
  c.strokeStyle = '#ffd94d'; c.lineWidth = 3; c.stroke();
  return [x, y];
}

export function draw(c, G, t) {
  c.save();
  if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  drawBackdrop(c, t);
  // top bar
  c.fillStyle = 'rgba(24,16,34,0.88)'; c.fillRect(0, 0, W, 56);
  text(c, '🌅 SENJA DI BENTENG RAWA', 22, 29, 24, '#ffd94d', true);
  text(c, 'taktik bergiliran • grid 12×9 • kalahkan semua musuh', 452, 29, 14.5, '#ffe9c4');
  for (const b of buttonRects()) {
    if (b.y >= 100) continue;
    c.fillStyle = '#8e4a26'; roundRect(c, b.x, b.y, b.w, b.h, 8); c.fill();
    c.strokeStyle = '#ffd94d'; c.lineWidth = 1.6; c.stroke();
    text(c, b.id === 'mute' && G.muted ? '✕ BISU' : b.label, b.x + b.w / 2, b.y + b.h / 2, 12.5, '#fff', true, 'center');
  }
  // board frame + tiles
  c.fillStyle = 'rgba(20,14,24,0.85)'; roundRect(c, OX - 8, OY - 8, COLS * TILE + 16, ROWS * TILE + 16, 12); c.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(c, G.map, x, y, t);
  // movement overlay (blue) — never hides terrain: translucent + border
  if (G.reachable && G.active && G.active.side === 'player' && G.screen === 'battle') {
    for (const tl of G.reachable.tiles) {
      const [px, py] = tileXY(tl.x, tl.y);
      c.fillStyle = 'rgba(50,130,255,0.48)'; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(190,225,255,0.95)'; c.lineWidth = 2; c.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.beginPath(); c.arc(px + TILE / 2, py + TILE - 11, 3.2, 0, 7); c.fill();
    }
  }
  // attack / special target overlay (red)
  for (const tl of G.targetTiles || []) {
    const [px, py] = tileXY(tl.x, tl.y);
    c.fillStyle = G.mode === 'special' ? 'rgba(230,90,220,0.40)' : 'rgba(255,70,50,0.42)';
    c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    c.strokeStyle = '#ffb0a0'; c.lineWidth = 2.4; c.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    text(c, '◎', px + TILE / 2, py + 13, 15, '#ffffff', true, 'center');
  }
  // path preview dots
  if (G.path && G.path.length > 1) {
    c.fillStyle = '#ffffff';
    for (const p of G.path) { c.beginPath(); c.arc(cx(p.x), cy(p.y), 5, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3; c.setLineDash([2, 7]);
    c.beginPath(); G.path.forEach((p, i) => i ? c.lineTo(cx(p.x), cy(p.y)) : c.moveTo(cx(p.x), cy(p.y))); c.stroke();
    c.setLineDash([]);
  }
  // hover tile
  if (G.hoverTile) {
    const [px, py] = tileXY(G.hoverTile.x, G.hoverTile.y);
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.strokeRect(px + 1.5, py + 1.5, TILE - 3, TILE - 3);
  }
  const sorted = G.units.filter(u => u.alive).slice().sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(c, u, t, G.active && u.id === G.active.id, G.hoverUnit && u.id === G.hoverUnit.id);
  // particles + floating numbers
  for (const p of G.particles) {
    c.globalAlpha = Math.max(0, p.life);
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of G.floaters) {
    c.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(c, f.s, f.x, f.y, f.size, f.color, true, 'center');
  }
  c.globalAlpha = 1;
  drawSidebar(c, G, t);
  // terrain legend strip under the board
  const legend = [['F', 'Hutan +20%'], ['H', 'Bukit +15%'], ['S', 'Rawa lambat'], ['W', 'Sungai'], ['T', 'Benteng +30%']];
  legend.forEach(([ch, label], i) => {
    const lx = OX + i * 158, ly = 688;
    c.fillStyle = TERRAIN[ch].color; roundRect(c, lx, ly - 11, 22, 22, 4); c.fill();
    c.strokeStyle = 'rgba(255,205,110,0.6)'; c.lineWidth = 1.2; c.stroke();
    text(c, label, lx + 28, ly, 13, '#ffe9c4');
  });
  // scene banner ribbon (cover / range screenshot scenes, cleared on first click)
  if (G.banner) {
    c.fillStyle = 'rgba(24,16,34,0.97)'; roundRect(c, OX - 4, 8, COLS * TILE + 8, 40, 10); c.fill();
    c.strokeStyle = '#ffd94d'; c.lineWidth = 2.4; c.stroke();
    text(c, G.banner, OX + COLS * TILE / 2, 29, 19, '#ffd94d', true, 'center');
  }
  c.restore();

  if (G.screen === 'title') {
    c.fillStyle = 'rgba(18,10,28,0.45)'; c.fillRect(0, 0, W, H);
    const [x, y] = [70, 96];
    c.fillStyle = 'rgba(34,20,44,0.94)'; roundRect(c, x, y, 700, 470, 20); c.fill();
    c.strokeStyle = '#ffd94d'; c.lineWidth = 3.5; c.stroke();
    text(c, 'SENJA DI', x + 350, y + 74, 58, '#ffd94d', true, 'center');
    text(c, 'BENTENG RAWA', x + 350, y + 140, 64, '#ff9a4d', true, 'center');
    text(c, 'Taktik bergiliran di rawa bakau: 5 pahlawan, 3 peta,', x + 350, y + 196, 19, '#fff2dc', false, 'center');
    text(c, 'medan yang menentukan, jurus yang berpadu.', x + 350, y + 224, 19, '#fff2dc', false, 'center');
    const feats = ['⬢ Grid 12×9 — hutan, bukit, rawa, sungai & benteng', '⬢ Urutan giliran jelas, ramalan kerusakan sebelum menyerang', '⬢ Serangan balasan, kepungan, tabib & jurus area'];
    feats.forEach((s, i) => text(c, s, x + 84, y + 272 + i * 34, 17, '#cfe3b8'));
    c.fillStyle = '#c0392b'; roundRect(c, x + 190, y + 382, 320, 58, 12); c.fill();
    c.strokeStyle = '#ffd94d'; c.lineWidth = 3; c.stroke();
    text(c, '▶  MULAI BERTEMPUR', x + 350, y + 412, 23, '#ffffff', true, 'center');
  }
  if (G.screen === 'help' || G.screen === 'pause') {
    const [x, y] = overlayPanel(c, 760, 540);
    text(c, G.screen === 'pause' ? '⏸ JEDA' : 'CARA BERMAIN', x + 380, y + 46, 32, '#ffd94d', true, 'center');
    const lines = [
      'Setiap unit bertindak sesuai URUTAN GILIRAN (kecepatan).',
      'Klik petak BIRU untuk bergerak (medan memengaruhi biaya gerak).',
      'Klik musuh MERAH untuk menyerang — ramalan tampil sebelum klik.',
      'Hutan +20% dan benteng +30% perlindungan; bukit +10% kena.',
      'Kepung musuh dari dua sisi: +15% peluang kena.',
      'Tabib menyembuhkan sekutu; setiap pahlawan punya ★ JURUS.',
      'Musuh menyerang balik bila kamu dalam jaraknya!',
      'Kalahkan semua musuh di 3 peta. Pilih peningkatan antar-peta.',
      '',
      'Tombol: Spasi = tunggu • U = urungkan gerak • H = bantuan',
      'P/Esc = jeda • M = suara • Enter = mulai / lanjut',
    ];
    lines.forEach((s, i) => text(c, s, x + 60, y + 104 + i * 34, 17.5, '#fff2dc'));
    text(c, 'Klik di mana saja untuk kembali', x + 380, y + 500, 15, '#ffb37a', false, 'center');
  }
  if (G.screen === 'upgrade') {
    const [x, y] = overlayPanel(c, 980, 420);
    text(c, '🏆 PETA DIREBUT!', x + 490, y + 58, 38, '#ffd94d', true, 'center');
    text(c, 'Pilih satu peningkatan untuk regumu sebelum peta berikutnya:', x + 490, y + 104, 18, '#fff2dc', false, 'center');
    G.upgrades.forEach((up, i) => {
      const bx = x + 40 + i * 308, by = y + 150;
      c.fillStyle = G.hoverUpgrade === i ? '#6e3a1e' : 'rgba(255,240,210,0.12)';
      roundRect(c, bx, by, 284, 190, 14); c.fill();
      c.strokeStyle = '#ffd94d'; c.lineWidth = 2.5; c.stroke();
      text(c, ['🛡', '⚔', '🥾'][i], bx + 142, by + 52, 44, '#fff', true, 'center');
      text(c, up.title, bx + 142, by + 104, 20, '#ffd94d', true, 'center');
      const words = up.desc.split(' '); let line = '', ly = by + 138;
      for (const w of words) { if ((line + w).length > 30) { text(c, line, bx + 142, ly, 15, '#fff2dc', false, 'center'); ly += 22; line = ''; } line += w + ' '; }
      text(c, line, bx + 142, ly, 15, '#fff2dc', false, 'center');
    });
  }
  if (G.screen === 'victory' || G.screen === 'defeat') {
    const win = G.screen === 'victory';
    const [x, y] = overlayPanel(c, 760, 500);
    text(c, win ? '🌅 BENTENG RAWA BEBAS!' : '🌧 REGU GUGUR DI RAWA', x + 380, y + 66, 38, win ? '#ffd94d' : '#ff8a7a', true, 'center');
    text(c, win ? 'Panglima Rawa jatuh. Senja kembali milik warga bakau.' : 'Rawa menelan langkah terakhir regumu… coba lagi!', x + 380, y + 116, 18, '#fff2dc', false, 'center');
    const st = G.stats;
    const rows = [
      ['Peta ditaklukkan', `${st.maps} / 3`], ['Total ronde', `${st.rounds}`],
      ['Musuh dikalahkan', `${st.kills}`], ['Pahlawan gugur', `${st.lost}`],
      ['Kerusakan diberikan', `${st.damage}`], ['Penyembuhan', `${st.healed}`],
    ];
    rows.forEach(([k, v], i) => {
      text(c, k, x + 180, y + 176 + i * 40, 19, '#cfe3b8');
      text(c, v, x + 580, y + 176 + i * 40, 19, '#ffffff', true, 'right');
    });
    c.fillStyle = '#c0392b'; roundRect(c, x + 220, y + 428, 320, 54, 12); c.fill();
    c.strokeStyle = '#ffd94d'; c.lineWidth = 3; c.stroke();
    text(c, '↻  MAIN LAGI (Enter)', x + 380, y + 456, 21, '#ffffff', true, 'center');
  }
}
