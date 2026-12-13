// Seeded screenshot scenes (?shot=cover|battle|range|victory&seed=7).
// Each scene stages a real mid-game state through the same state the game uses,
// so screenshots are honest renders of the game's own code.
export const SHOT_SCENES = ['cover', 'battle', 'range', 'victory'];

export function setupShot(G, name, api) {
  const place = (cls, side, x, y, hp) => {
    const u = G.units.find(v => v.cls === cls && v.side === side && v.alive);
    if (u) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; }
    return u;
  };
  if (name === 'cover' || name === 'battle') {
    api.loadMap(0);
    G.round = 3;
    place('tombak', 'player', 4, 4); place('panah', 'player', 5, 3);
    place('tabib', 'player', 2, 5); place('kavaleri', 'player', 4, 6);
    place('dukun', 'player', 3, 5, 15);
    const rampoks = G.units.filter(u => u.cls === 'rampok');
    const put = (u, x, y, hp) => { if (u) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; } };
    put(rampoks[0], 6, 4, 11); put(rampoks[1], 7, 6, 20); put(rampoks[2], 8, 2, 9);
    place('brute', 'enemy', 7, 4, 31); place('liar', 'enemy', 9, 3);
    const liar2 = G.units.filter(u => u.cls === 'liar')[1];
    if (liar2) { liar2.x = 9; liar2.y = 6; liar2.px = 9; liar2.py = 6; }
    G.log = ['Kavaleri menyerbu Perampok: -9 HP!', 'Pemanah membidik dari bukit (+10% kena).', 'Tabib memulihkan Dukun Api +8 HP.'];
    const panah = G.units.find(u => u.cls === 'panah');
    api.setActive(panah);
    const target = G.units.find(u => u.cls === 'rampok' && u.x === 6);
    api.showForecast(target);
    api.addFloaterAt(6, 4, '-9', '#ffe27a', 30);
    api.addFloaterAt(3, 5, '+8', '#8aff9a', 24);
    api.burstAt(6, 4, '#ffb347', 16);
    G.screen = 'battle';
    if (name === 'cover') G.banner = 'SENJA DI BENTENG RAWA — taktik bergiliran di rawa bakau';
  } else if (name === 'range') {
    api.loadMap(1);
    G.round = 4;
    place('tombak', 'player', 4, 4); place('panah', 'player', 3, 3);
    place('tabib', 'player', 3, 5); place('kavaleri', 'player', 5, 5, 20);
    place('dukun', 'player', 4, 3);
    place('brute', 'enemy', 6, 4, 26); place('dukunR', 'enemy', 8, 3);
    const dr2 = G.units.filter(u => u.cls === 'dukunR')[1];
    if (dr2) { dr2.x = 8; dr2.y = 5; dr2.px = 8; dr2.py = 5; }
    place('rampok', 'enemy', 7, 6);
    const r2 = G.units.filter(u => u.cls === 'rampok')[1];
    if (r2) { r2.x = 9; r2.y = 2; r2.px = 9; r2.py = 2; }
    place('liar', 'enemy', 10, 4);
    G.log = ['Dukun Api menyiapkan Ledak Rawa…', 'Benteng memberi perlindungan 30%.', 'Kepung musuh: +15% peluang kena!'];
    const dukun = G.units.find(u => u.cls === 'dukun');
    api.setActive(dukun);
    api.enterSpecialMode();
    api.showForecast(G.units.find(u => u.cls === 'brute'));
    api.burstAt(4, 3, '#c89aff', 12);
    G.screen = 'battle';
    G.banner = 'JURUS AREA — petak merah muda adalah sasaran Ledak Rawa';
  } else if (name === 'victory') {
    api.loadMap(2);
    G.round = 9;
    place('tombak', 'player', 8, 4, 18); place('panah', 'player', 7, 3);
    place('tabib', 'player', 7, 5); place('kavaleri', 'player', 9, 5, 12);
    place('dukun', 'player', 8, 6, 9);
    for (const u of G.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    G.stats = { maps: 3, rounds: 23, kills: 21, lost: 1, damage: 214, healed: 46 };
    G.log = ['Panglima Rawa tumbang!', 'Benteng Senja bebas.'];
    api.setActive(G.units.find(u => u.cls === 'tombak'));
    api.burstAt(8, 4, '#ffd94d', 26); api.burstAt(9, 5, '#8aff9a', 18);
    G.screen = 'victory';
  }
}
