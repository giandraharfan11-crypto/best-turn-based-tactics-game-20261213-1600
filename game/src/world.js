// World model: unit creation, terrain-aware movement (Dijkstra), combat forecast math.
import { CLASSES, COLS, ROWS, TERRAIN } from './config.js';
import { clamp, dist } from './random.js';

let nextId = 1;
export function makeUnit(cls, side, x, y, bonus) {
  const c = CLASSES[cls];
  const b = bonus || { hp: 0, atk: 0, move: 0 };
  return {
    id: nextId++, cls, side, x, y, px: x, py: y,
    name: c.label, glyph: c.glyph, color: c.color,
    maxHp: c.hp + (side === 'player' ? b.hp : 0),
    hp: c.hp + (side === 'player' ? b.hp : 0),
    move: c.move + (side === 'player' ? b.move : 0),
    minR: c.minR, maxR: c.maxR,
    atk: c.atk + (side === 'player' ? b.atk : 0),
    def: c.def, spd: c.spd, special: c.special, sdesc: c.sdesc,
    cooldown: 0, acted: false, moved: false, alive: true, flash: 0, buffAtk: 0,
  };
}

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TERRAIN.W;
  return TERRAIN[map.rows[y][x]] || TERRAIN['.'];
}
export function unitAt(units, x, y) {
  return units.find(u => u.alive && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs; occupied tiles block, allies may be passed through.
export function reachableTiles(map, units, unit, extraMove = 0) {
  const budget = unit.move + extraMove;
  const best = new Map(), prev = new Map();
  const key = (x, y) => x + ',' + y;
  best.set(key(unit.x, unit.y), 0);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      let step = terrainAt(map, nx, ny).cost;
      if (unit.cls === 'kavaleri' && map.rows[ny][nx] === 'S') step = 1; // swamp sandals
      if (step >= 99) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nc = cost + step;
      if (nc > budget) continue;
      if (nc < (best.get(key(nx, ny)) ?? 999)) {
        best.set(key(nx, ny), nc);
        prev.set(key(nx, ny), key(x, y));
        queue.push([nc, nx, ny]);
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of best) {
    const [x, y] = k.split(',').map(Number);
    if (unitAt(units, x, y) && !(x === unit.x && y === unit.y)) continue;
    tiles.push({ x, y, cost });
  }
  return { tiles, prev, best };
}

export function pathTo(prev, unit, tx, ty) {
  const path = [];
  let k = tx + ',' + ty;
  const start = unit.x + ',' + unit.y;
  let guard = 0;
  while (k && guard++ < 60) {
    const [x, y] = k.split(',').map(Number);
    path.unshift({ x, y });
    if (k === start) break;
    k = prev.get(k);
  }
  return path;
}

export function inRange(unit, target) {
  const d = dist(unit, target);
  return d >= unit.minR && d <= unit.maxR;
}
export function targetsFrom(units, unit, x = unit.x, y = unit.y) {
  return units.filter(u => u.alive && u.side !== unit.side &&
    Math.abs(u.x - x) + Math.abs(u.y - y) >= unit.minR &&
    Math.abs(u.x - x) + Math.abs(u.y - y) <= unit.maxR);
}

// Forecast: damage, hit chance (terrain cover, hill height, flanking), counterattack.
export function forecast(map, units, attacker, defender) {
  const cover = terrainAt(map, defender.x, defender.y).def;
  const hillBonus = map.rows[attacker.y][attacker.x] === 'H' ? 10 : 0;
  const flank = units.some(u => u.alive && u.side === attacker.side && u.id !== attacker.id && dist(u, defender) === 1) ? 15 : 0;
  const hit = clamp(88 - cover + hillBonus + flank, 35, 99);
  const dmg = Math.max(1, attacker.atk + attacker.buffAtk - defender.def);
  let counter = null;
  if (defender.hp - dmg > 0 && inRange(defender, attacker)) {
    const cCover = terrainAt(map, attacker.x, attacker.y).def;
    counter = {
      dmg: Math.max(1, Math.round((defender.atk - attacker.def) * 0.7)),
      hit: clamp(85 - cCover, 35, 99),
    };
  }
  return { dmg, hit, cover, flank, hillBonus, counter, lethal: dmg >= defender.hp };
}

// Allies a healer can mend from its current tile (range 2, wounded only).
export function healTargets(units, healer) {
  return units.filter(u => u.alive && u.side === 'player' && u.id !== healer.id &&
    dist(u, healer) <= 2 && u.hp < u.maxHp);
}

export function initiativeOrder(units) {
  return units.filter(u => u.alive).slice().sort((a, b) =>
    b.spd - a.spd || (a.side === 'player' ? -1 : 1) || a.id - b.id);
}
