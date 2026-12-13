// Senja di Benteng Rawa — data: terrain, unit classes, and the three campaign maps.
export const COLS = 12, ROWS = 9, TILE = 66, OX = 24, OY = 76;

export const TERRAIN = {
  '.': { name: 'Padang', cost: 1, def: 0, color: '#7fa653', dark: '#6b9046' },
  'R': { name: 'Jalan Tanah', cost: 1, def: 0, color: '#b99a62', dark: '#a88952' },
  'F': { name: 'Hutan Bakau', cost: 2, def: 20, color: '#3e7a4a', dark: '#32653d' },
  'H': { name: 'Bukit', cost: 2, def: 15, color: '#a8a06a', dark: '#948c56' },
  'S': { name: 'Rawa', cost: 3, def: 5, color: '#5d8a7a', dark: '#4c7466' },
  'W': { name: 'Sungai', cost: 99, def: 0, color: '#3d7ea6', dark: '#326c8e' },
  'T': { name: 'Benteng', cost: 1, def: 30, color: '#9a8a7a', dark: '#847462' },
};

export const CLASSES = {
  tombak:  { label: 'Penombak', glyph: 'T', hp: 34, move: 4, minR: 1, maxR: 1, atk: 11, def: 3, spd: 6, color: '#e8b64c', special: 'Sapu Tombak', sdesc: 'Serang semua musuh bersebelahan' },
  panah:   { label: 'Pemanah', glyph: 'P', hp: 24, move: 4, minR: 2, maxR: 3, atk: 10, def: 1, spd: 8, color: '#7ec850', special: 'Hujan Panah', sdesc: 'Hujan panah area 3x3 jarak 2-4' },
  tabib:   { label: 'Tabib', glyph: '✚', hp: 25, move: 4, minR: 1, maxR: 2, atk: 5, def: 1, spd: 7, color: '#f2f0e4', special: 'Berkah Senja', sdesc: 'Pulihkan semua sekutu di dekatmu' },
  kavaleri:{ label: 'Kavaleri', glyph: 'K', hp: 30, move: 6, minR: 1, maxR: 1, atk: 12, def: 2, spd: 9, color: '#e0704c', special: 'Serbuan Kuda', sdesc: '+3 gerak dan +4 serangan giliran ini' },
  dukun:   { label: 'Dukun Api', glyph: 'D', hp: 22, move: 3, minR: 1, maxR: 2, atk: 13, def: 0, spd: 5, color: '#b06ce0', special: 'Ledak Rawa', sdesc: 'Ledakan api area 3x3 jarak 1-3' },
  rampok:  { label: 'Perampok', glyph: 'r', hp: 20, move: 4, minR: 1, maxR: 1, atk: 7, def: 1, spd: 6, color: '#c0453e', special: '-', sdesc: '' },
  liar:    { label: 'Pemanah Liar', glyph: 'l', hp: 17, move: 4, minR: 2, maxR: 3, atk: 7, def: 0, spd: 7, color: '#a85a3e', special: '-', sdesc: '' },
  brute:   { label: 'Penggempur', glyph: 'B', hp: 34, move: 3, minR: 1, maxR: 1, atk: 11, def: 3, spd: 3, color: '#8e3b46', special: '-', sdesc: '' },
  dukunR:  { label: 'Dukun Rawa', glyph: 'd', hp: 18, move: 3, minR: 1, maxR: 2, atk: 10, def: 0, spd: 5, color: '#6a9a4e', special: '-', sdesc: '' },
  panglima:{ label: 'Panglima Rawa', glyph: '★', hp: 44, move: 4, minR: 1, maxR: 1, atk: 12, def: 4, spd: 6, color: '#5a2a6e', special: '-', sdesc: '' },
};

export const MAPS = [
  {
    name: 'Peta 1 — Gerbang Bakau', goal: 'Kalahkan semua perampok rawa!',
    rows: [
      '..FF....SS..',
      '.F....RR..S.',
      '...HH.RR.FF.',
      '.S..H.RR..F.',
      '.SS...RR.WW.',
      '..F...RR.WW.',
      '.F..HH.RR...',
      '...H..RR.SS.',
      '..FF....S...',
    ],
    players: [['tombak',1,4],['panah',0,2],['tabib',0,6],['kavaleri',1,7],['dukun',0,4]],
    enemies: [['rampok',9,2],['rampok',10,5],['liar',11,3],['rampok',8,6],['liar',11,6],['brute',10,4],['rampok',9,7]],
  },
  {
    name: 'Peta 2 — Sungai Keruh', goal: 'Seberangi jembatan, rebut benteng!',
    rows: [
      '..F.WW..FF..',
      '.H..WW.F..T.',
      '....WW...TT.',
      '.FF.RR..F...',
      '..S.RR.S..H.',
      '.F..RR...HH.',
      '....WW.F....',
      '.HH.WW..SS..',
      '..F.WW..S.F.',
    ],
    players: [['tombak',1,4],['panah',0,3],['tabib',0,5],['kavaleri',2,6],['dukun',1,2]],
    enemies: [['rampok',8,2],['liar',10,1],['dukunR',9,4],['brute',8,5],['rampok',7,3],['liar',11,6],['rampok',9,7],['dukunR',10,3]],
  },
  {
    name: 'Peta 3 — Benteng Senja', goal: 'Jatuhkan Panglima Rawa di bentengnya!',
    rows: [
      '.FF...SS.TT.',
      '.F..H.S..TTT',
      '...HH...F.T.',
      '.S....RR....',
      '..SS..RR.HH.',
      '.F....RR..H.',
      '..FF..RR.SS.',
      '.H....SS..F.',
      '..FF...S....',
    ],
    players: [['tombak',1,4],['panah',0,2],['tabib',0,6],['kavaleri',1,7],['dukun',0,4]],
    enemies: [['brute',8,4],['liar',10,2],['dukunR',9,6],['rampok',7,2],['rampok',7,6],['liar',11,5],['dukunR',10,7],['panglima',10,3]],
  },
];

// Terrain legend order used by the renderer's legend strip under the board.
export const TERRAIN_LEGEND = ['F', 'H', 'S', 'W', 'T'];

export const UPGRADES = [
  { id: 'hp', title: 'Perisai Rotan', desc: '+6 HP maksimum untuk seluruh regu, pulih penuh.' },
  { id: 'atk', title: 'Baja Tempa Senja', desc: '+2 serangan untuk seluruh regu.' },
  { id: 'move', title: 'Sandal Rawa', desc: '+1 gerak untuk seluruh regu, pulih penuh.' },
];
