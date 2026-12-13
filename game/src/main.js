// Senja di Benteng Rawa — turn flow, player actions, enemy AI, campaign progression.
import { MAPS, UPGRADES, COLS, ROWS } from './config.js';
import { makeRng, seedFromUrl, shotFromUrl, clamp, dist } from './random.js';
import { makeUnit, reachableTiles, pathTo, targetsFrom, healTargets, forecast, initiativeOrder, unitAt, inRange } from './world.js';
import { draw, buttonRects, W, H } from './render.js';
import { attachInput, tileAt, moveCursor, tileCenterPx } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { setupShot, SHOT_SCENES } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const rng = makeRng(seedFromUrl());

const G = {
  screen: 'title', mapIndex: 0, map: MAPS[0], units: [], order: [], turnIdx: 0,
  active: null, round: 1, mode: 'normal', reachable: null, targetTiles: [],
  hoverTile: null, hoverUnit: null, hoverUpgrade: -1, forecast: null, forecastTarget: null,
  path: null, log: [], particles: [], floaters: [], shake: 0, banner: '',
  bonus: { hp: 0, atk: 0, move: 0 }, upgrades: UPGRADES, undoState: null,
  stats: { maps: 0, rounds: 0, kills: 0, lost: 0, damage: 0, healed: 0 },
  busy: false, muted: false, extraMove: 0,
};

function log(s) { G.log.push(s); if (G.log.length > 30) G.log.shift(); }
function burstAt(tx, ty, color, n = 14) {
  const p = tileCenterPx(tx, ty);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, sp = 0.6 + rng() * 2.4;
    G.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, r: 2 + rng() * 3.4, color, life: 1 });
  }
}
function addFloaterAt(tx, ty, s, color, size = 24) {
  const p = tileCenterPx(tx, ty);
  G.floaters.push({ x: p.x, y: p.y - 34, s, color, size, life: 1.6 });
}

function loadMap(idx) {
  G.mapIndex = idx; G.map = MAPS[idx]; G.round = 1; G.mode = 'normal';
  G.units = [
    ...G.map.players.map(([cls, x, y]) => makeUnit(cls, 'player', x, y, G.bonus)),
    ...G.map.enemies.map(([cls, x, y]) => makeUnit(cls, 'enemy', x, y, null)),
  ];
  G.order = initiativeOrder(G.units);
  G.log = [G.map.goal, 'Urutan giliran menurut kecepatan.'];
  G.undoState = null; G.forecast = null; G.forecastTarget = null; G.banner = '';
}
function newCampaign() {
  G.bonus = { hp: 0, atk: 0, move: 0 };
  G.stats = { maps: 0, rounds: 0, kills: 0, lost: 0, damage: 0, healed: 0 };
  loadMap(0);
  G.screen = 'battle';
  beginRound();
}

function refreshTargets() {
  if (!G.active || G.active.side !== 'player') { G.targetTiles = []; return; }
  if (G.mode === 'special') { G.targetTiles = specialTiles(G.active); return; }
  const foes = targetsFrom(G.units, G.active);
  const allies = G.active.cls === 'tabib' ? healTargets(G.units, G.active) : [];
  G.targetTiles = [...foes, ...allies].map(u => ({ x: u.x, y: u.y }));
}
function setActive(u) {
  G.active = u; G.mode = 'normal'; G.extraMove = 0; G.undoState = null;
  G.forecast = null; G.forecastTarget = null; G.path = null;
  if (u && u.side === 'player') {
    G.reachable = reachableTiles(G.map, G.units, u);
  } else G.reachable = null;
  refreshTargets();
}
function showForecast(target) {
  if (target && G.active) { G.forecast = forecast(G.map, G.units, G.active, target); G.forecastTarget = target; }
}

function beginRound() {
  G.order = initiativeOrder(G.units);
  for (const u of G.units) { u.acted = false; u.moved = false; u.buffAtk = 0; if (u.cooldown > 0) u.cooldown--; }
  G.turnIdx = 0;
  advanceTurn();
}
function advanceTurn() {
  if (checkMapEnd()) return;
  while (G.turnIdx < G.order.length && !G.order[G.turnIdx].alive) G.turnIdx++;
  if (G.turnIdx >= G.order.length) {
    G.round++; G.stats.rounds++;
    log(`— Ronde ${G.round} dimulai —`);
    beginRound(); return;
  }
  const u = G.order[G.turnIdx];
  setActive(u);
  if (u.side === 'enemy') { G.busy = true; setTimeout(() => enemyAct(u), 620); }
  else { G.busy = false; sfx.turn(); log(`Giliran ${u.name}: gerak ${u.move}, jarak ${u.minR}-${u.maxR}.`); }
}
function endTurn() {
  if (G.active) { G.active.acted = true; G.active.buffAtk = 0; }
  G.mode = 'normal'; G.undoState = null; G.forecast = null; G.forecastTarget = null;
  G.turnIdx++;
  advanceTurn();
}

function checkMapEnd() {
  if (G.screen !== 'battle') return false;
  const foes = G.units.some(u => u.alive && u.side === 'enemy');
  const heroes = G.units.some(u => u.alive && u.side === 'player');
  if (!heroes) { G.screen = 'defeat'; sfx.lose(); return true; }
  if (!foes) {
    G.stats.maps = G.mapIndex + 1;
    if (G.mapIndex >= MAPS.length - 1) { G.screen = 'victory'; sfx.win(); }
    else { G.screen = 'upgrade'; sfx.win(); }
    return true;
  }
  return false;
}

function applyDamage(target, dmg, source) {
  target.hp -= dmg; target.flash = 8;
  burstAt(target.x, target.y, '#ff7a5a', 12);
  addFloaterAt(target.x, target.y, `-${dmg}`, '#ffe27a', 27);
  if (source && source.side === 'player') G.stats.damage += dmg;
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false;
    burstAt(target.x, target.y, '#ffffff', 24);
    addFloaterAt(target.x, target.y, 'TUMBANG!', '#ff8a7a', 22);
    log(`${target.name} tumbang!`);
    if (target.side === 'enemy') G.stats.kills++; else G.stats.lost++;
    sfx.death(); G.shake = 7;
  }
}

function doAttack(attacker, defender) {
  const f = forecast(G.map, G.units, attacker, defender);
  const crit = rng() < 0.12;
  if (rng() * 100 < f.hit) {
    const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
    log(`${attacker.name} ${crit ? 'KRITIS ' : ''}menyerang ${defender.name}: -${dmg} HP (kena ${f.hit}%).`);
    if (crit) addFloaterAt(defender.x, defender.y, 'KRITIS!', '#ffd94d', 24);
    applyDamage(defender, dmg, attacker);
    crit ? sfx.crit() : sfx.hit(); G.shake = Math.max(G.shake, 4);
  } else {
    log(`${attacker.name} meleset! ${defender.name} berlindung di medan (kena hanya ${f.hit}%).`);
    addFloaterAt(defender.x, defender.y, 'MELESET', '#cfe3ff', 20);
    sfx.miss();
  }
  // counterattack if defender survived and attacker is in its range
  if (defender.alive && attacker.alive && f.counter) {
    setTimeout(() => {
      if (!defender.alive || !attacker.alive) return;
      if (rng() * 100 < f.counter.hit) {
        log(`${defender.name} menyerang balik: -${f.counter.dmg} HP.`);
        applyDamage(attacker, f.counter.dmg, defender); sfx.hit();
      } else {
        log(`Serangan balasan ${defender.name} meleset.`);
        addFloaterAt(attacker.x, attacker.y, 'MELESET', '#cfe3ff', 18); sfx.miss();
      }
      checkMapEnd();
    }, 420);
  }
}

function doHeal(healer, ally) {
  const amt = Math.min(10, ally.maxHp - ally.hp);
  ally.hp += amt; G.stats.healed += amt;
  burstAt(ally.x, ally.y, '#8aff9a', 16);
  addFloaterAt(ally.x, ally.y, `+${amt}`, '#8aff9a', 26);
  log(`${healer.name} memulihkan ${ally.name} +${amt} HP.`);
  sfx.heal();
}

function specialTiles(u) {
  const tiles = [];
  const range = u.cls === 'panah' ? [2, 4] : u.cls === 'dukun' ? [1, 3] : u.cls === 'tombak' ? [1, 1] : [0, 0];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - u.x) + Math.abs(y - u.y);
    if (d >= range[0] && d <= range[1]) tiles.push({ x, y });
  }
  return tiles;
}
function enterSpecialMode() {
  const u = G.active;
  if (!u || u.side !== 'player' || u.cooldown > 0) return;
  if (u.cls === 'tabib') { // instant blessing
    u.cooldown = 3;
    for (const a of G.units.filter(v => v.alive && v.side === 'player' && dist(v, u) <= 2)) {
      const amt = Math.min(8, a.maxHp - a.hp);
      if (amt > 0) { a.hp += amt; G.stats.healed += amt; addFloaterAt(a.x, a.y, `+${amt}`, '#8aff9a', 22); }
    }
    burstAt(u.x, u.y, '#ffe9a8', 26); log(`${u.name}: Berkah Senja memulihkan sekutu di dekatnya!`);
    sfx.special(); endTurn(); return;
  }
  if (u.cls === 'kavaleri') { // instant charge buff, keeps acting
    u.cooldown = 3; u.buffAtk += 4; G.extraMove = 3; u.moved = false;
    G.reachable = reachableTiles(G.map, G.units, u, G.extraMove);
    burstAt(u.x, u.y, '#ffb347', 20);
    log(`${u.name}: Serbuan Kuda! +3 gerak, +4 serangan giliran ini.`);
    sfx.special(); refreshTargets(); return;
  }
  G.mode = 'special'; refreshTargets(); sfx.select();
  log(`${u.name} menyiapkan ${u.special} — pilih sasaran.`);
}
function applySpecial(tile) {
  const u = G.active;
  u.cooldown = 3;
  if (u.cls === 'tombak') {
    const foes = G.units.filter(v => v.alive && v.side === 'enemy' && dist(v, u) === 1);
    log(`${u.name}: Sapu Tombak menghantam ${foes.length} musuh!`);
    for (const f of foes) applyDamage(f, Math.max(1, u.atk - 2 - f.def), u);
    burstAt(u.x, u.y, '#ffd94d', 24);
  } else { // AoE 3x3 for panah / dukun
    const foes = G.units.filter(v => v.alive && v.side === 'enemy' && Math.abs(v.x - tile.x) <= 1 && Math.abs(v.y - tile.y) <= 1);
    log(`${u.name}: ${u.special} menghujani area — ${foes.length} musuh terkena!`);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) burstAt(tile.x + dx, tile.y + dy, u.cls === 'dukun' ? '#ff9a4d' : '#cfe3b8', 8);
    for (const f of foes) {
      if (rng() < 0.9) applyDamage(f, Math.max(1, u.atk - 2 - f.def), u);
      else addFloaterAt(f.x, f.y, 'MELESET', '#cfe3ff', 18);
    }
    G.shake = 8;
  }
  sfx.special();
  G.mode = 'normal';
  setTimeout(endTurn, 380);
}

function moveActiveTo(tile) {
  const u = G.active;
  if (!G.undoState) G.undoState = { x: u.x, y: u.y };
  u.x = tile.x; u.y = tile.y; u.moved = true;
  G.path = null; sfx.move();
  G.reachable = { tiles: [{ x: u.x, y: u.y, cost: 0 }], prev: new Map(), best: new Map() };
  refreshTargets();
  const foes = targetsFrom(G.units, u);
  if (foes.length) showForecast(foes.slice().sort((a, b) => a.hp - b.hp)[0]);
}

// Enemy AI: pick the move+attack with best expected damage (kill bonus, avoid
// standing in many heroes' range); otherwise advance toward the nearest hero.
function enemyAct(u) {
  if (!u.alive || G.screen !== 'battle') { endTurn(); return; }
  const reach = reachableTiles(G.map, G.units, u);
  let best = null;
  for (const tl of reach.tiles) {
    for (const hero of G.units.filter(v => v.alive && v.side === 'player')) {
      const d = Math.abs(hero.x - tl.x) + Math.abs(hero.y - tl.y);
      if (d < u.minR || d > u.maxR) continue;
      const ghost = { ...u, x: tl.x, y: tl.y };
      const f = forecast(G.map, G.units, ghost, hero);
      const exposure = G.units.filter(v => v.alive && v.side === 'player' && Math.abs(v.x - tl.x) + Math.abs(v.y - tl.y) <= v.maxR + 2).length;
      const score = f.dmg * f.hit / 100 + (f.lethal ? 14 : 0) + (hero.cls === 'tabib' ? 3 : 0) - exposure * 1.4 - tl.cost * 0.1;
      if (!best || score > best.score) best = { score, tile: tl, hero };
    }
  }
  if (best) {
    u.x = best.tile.x; u.y = best.tile.y; sfx.move();
    setTimeout(() => {
      if (u.alive && best.hero.alive) doAttack(u, best.hero);
      setTimeout(endTurn, 560);
    }, 480);
  } else {
    const heroes = G.units.filter(v => v.alive && v.side === 'player');
    let bestTile = { x: u.x, y: u.y }, bestScore = 1e9;
    for (const tl of reach.tiles) {
      const nearest = Math.min(...heroes.map(h => Math.abs(h.x - tl.x) + Math.abs(h.y - tl.y)));
      const score = nearest * 10 + tl.cost;
      if (score < bestScore) { bestScore = score; bestTile = tl; }
    }
    u.x = bestTile.x; u.y = bestTile.y; sfx.move();
    log(`${u.name} maju mendekati regumu.`);
    setTimeout(endTurn, 620);
  }
}

function onClick(pos) {
  sfx.select();
  if (G.banner && G.screen === 'battle') G.banner = '';
  if (G.screen === 'title') { newCampaign(); return; }
  if (G.screen === 'help' || G.screen === 'pause') { G.screen = G.prevScreen || 'battle'; return; }
  if (G.screen === 'victory' || G.screen === 'defeat') { G.screen = 'title'; loadMap(0); setActive(initiativeOrder(G.units)[0]); return; }
  if (G.screen === 'upgrade') {
    const i = G.hoverUpgrade;
    if (i >= 0) {
      const up = UPGRADES[i];
      if (up.id === 'hp') G.bonus.hp += 6;
      if (up.id === 'atk') G.bonus.atk += 2;
      if (up.id === 'move') G.bonus.move += 1;
      log(`Peningkatan dipilih: ${up.title}.`);
      loadMap(G.mapIndex + 1);
      G.screen = 'battle';
      beginRound();
    }
    return;
  }
  // buttons
  for (const b of buttonRects()) {
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
      if (b.id === 'help') { G.prevScreen = 'battle'; G.screen = 'help'; }
      else if (b.id === 'mute') toggleMute();
      else if (!G.busy && G.active && G.active.side === 'player') {
        if (b.id === 'special') enterSpecialMode();
        else if (b.id === 'wait') { log(`${G.active.name} menunggu.`); endTurn(); }
        else if (b.id === 'undo' && G.undoState) {
          G.active.x = G.undoState.x; G.active.y = G.undoState.y; G.active.moved = false;
          G.undoState = null; setActive(G.active); log('Gerakan diurungkan.');
        }
      }
      return;
    }
  }
  if (G.busy || !G.active || G.active.side !== 'player') return;
  const tile = tileAt(pos);
  if (!tile) return;
  const clicked = unitAt(G.units, tile.x, tile.y);
  if (G.mode === 'special') {
    if (specialTiles(G.active).some(t => t.x === tile.x && t.y === tile.y)) applySpecial(tile);
    return;
  }
  if (clicked && clicked.side === 'enemy') {
    if (inRange(G.active, clicked)) { doAttack(G.active, clicked); setTimeout(endTurn, 520); return; }
    // move into range first (best reachable tile), then show forecast
    if (!G.active.moved && G.reachable) {
      const opts = G.reachable.tiles.filter(tl => {
        const d = Math.abs(clicked.x - tl.x) + Math.abs(clicked.y - tl.y);
        return d >= G.active.minR && d <= G.active.maxR;
      }).sort((a, b) => a.cost - b.cost);
      if (opts.length) { moveActiveTo(opts[0]); showForecast(clicked); log(`${G.active.name} bergerak ke posisi serang — klik musuh untuk menyerang.`); return; }
    }
    showForecast(clicked); return;
  }
  if (clicked && clicked.side === 'player' && G.active.cls === 'tabib' && clicked.id !== G.active.id && dist(clicked, G.active) <= 2) {
    if (clicked.hp < clicked.maxHp) { doHeal(G.active, clicked); setTimeout(endTurn, 420); }
    return;
  }
  if (!G.active.moved && G.reachable && G.reachable.tiles.some(t => t.x === tile.x && t.y === tile.y)) {
    moveActiveTo(tile);
  }
}

function onMove(pos) {
  const tile = tileAt(pos);
  G.hoverTile = tile;
  G.hoverUnit = tile ? unitAt(G.units, tile.x, tile.y) : null;
  if (G.screen === 'upgrade') {
    G.hoverUpgrade = -1;
    for (let i = 0; i < 3; i++) {
      const bx = (W - 980) / 2 + 40 + i * 308, by = (H - 420) / 2 + 150;
      if (pos.x >= bx && pos.x <= bx + 284 && pos.y >= by && pos.y <= by + 190) G.hoverUpgrade = i;
    }
    return;
  }
  if (G.active && G.active.side === 'player' && G.mode === 'normal') {
    if (G.hoverUnit && G.hoverUnit.side === 'enemy' && inRange(G.active, G.hoverUnit)) showForecast(G.hoverUnit);
    else if (!G.hoverUnit) { /* keep last forecast */ }
    if (tile && G.reachable && !G.active.moved && G.reachable.prev) {
      G.path = G.reachable.tiles.some(t => t.x === tile.x && t.y === tile.y)
        ? pathTo(G.reachable.prev, G.active, tile.x, tile.y) : null;
    }
  }
}

function toggleMute() { G.muted = !isMuted(); setMuted(G.muted); }
function onKey(k) {
  if (k === 'm') { toggleMute(); return; }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { newCampaign(); return; }
  if ((G.screen === 'victory' || G.screen === 'defeat') && k === 'enter') { newCampaign(); return; }
  if (k === 'h') { if (G.screen === 'help') G.screen = 'battle'; else { G.prevScreen = G.screen; G.screen = 'help'; } return; }
  if (k === 'p' || k === 'escape') {
    if (G.mode === 'special') { G.mode = 'normal'; refreshTargets(); return; }
    if (G.screen === 'pause' || G.screen === 'help') G.screen = 'battle';
    else if (G.screen === 'battle') G.screen = 'pause';
    return;
  }
  if (G.screen !== 'battle' || G.busy || !G.active || G.active.side !== 'player') return;
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(k)) {
    G.hoverTile = moveCursor(G.hoverTile, k);
    const cursor = G.hoverTile;
    onMove(tileCenterPx(cursor.x, cursor.y));
    G.hoverTile = cursor; // onMove recomputes the same tile; keep the cursor object
    return;
  }
  if (k === 'enter' && G.hoverTile) { onClick(tileCenterPx(G.hoverTile.x, G.hoverTile.y)); return; }
  if (k === ' ') { log(`${G.active.name} menunggu.`); endTurn(); }
  if (k === 'u' && G.undoState) {
    G.active.x = G.undoState.x; G.active.y = G.undoState.y; G.active.moved = false;
    G.undoState = null; setActive(G.active);
  }
  if (k === 'j' || k === 'x') enterSpecialMode();
}

// ---- boot: title backdrop battle, or a seeded screenshot scene
loadMap(0);
setActive(initiativeOrder(G.units).find(u => u.side === 'player'));
const shot = shotFromUrl();
if (SHOT_SCENES.includes(shot)) document.body.classList.add('shot');
if (SHOT_SCENES.includes(shot)) {
  setupShot(G, shot, { loadMap, setActive, showForecast, enterSpecialMode, burstAt, addFloaterAt });
}
attachInput(canvas, {
  onMove, onClick,
  onRightClick: () => { if (G.mode === 'special') { G.mode = 'normal'; refreshTargets(); } },
  onKey,
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  for (const u of G.units) {
    u.px += (u.x - u.px) * Math.min(1, dt / 110);
    u.py += (u.y - u.py) * Math.min(1, dt / 110);
    if (Math.abs(u.x - u.px) < 0.01) u.px = u.x;
    if (Math.abs(u.y - u.py) < 0.01) u.py = u.y;
    if (u.flash > 0) u.flash--;
  }
  for (const p of G.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life -= dt / 750; }
  G.particles = G.particles.filter(p => p.life > 0);
  for (const f of G.floaters) { f.y -= dt / 26; f.life -= dt / 1600; }
  G.floaters = G.floaters.filter(f => f.life > 0);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt / 40);
  draw(ctx, G, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
