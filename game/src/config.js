// Emberfall Tactics — static design data: board geometry, terrain rules,
// the five hero classes and the Ashen Court's roster. Everything the other
// modules need to agree on lives here so a new map or roster is one edit.

export const COLS = 12;
export const ROWS = 9;
export const TILE = 64;

// Terrain codes used by the map strings in map.js.
//   cost   — movement points to enter (Infinity = impassable)
//   cover  — flat damage reduction for a unit standing here
//   label  — shown in the inspect card
export const TERRAIN = {
  '.': { name: 'Ember plains', cost: 1, cover: 0 },
  'f': { name: 'Cinderwood', cost: 2, cover: 2 },
  'm': { name: 'Ashen peaks', cost: Infinity, cover: 0 },
  'w': { name: 'Ember Ford river', cost: Infinity, cover: 0 },
  'b': { name: 'Stone bridge', cost: 1, cover: 0 },
  'F': { name: 'Old fort', cost: 1, cover: 3, mend: 4 },
  'r': { name: 'Ruined plaza', cost: 1, cover: 1 },
};

// Unit classes. range is [min, max] in Manhattan tiles; spd decides the
// turn-order listing and who strikes first when both can reach.
export const CLASSES = {
  knight: { title: 'Knight', glyph: 'K', hp: 30, atk: 11, def: 5, mov: 4, range: [1, 1], spd: 5,
            blurb: 'Armoured anchor of the line. Shrugs off blows that fell lesser heroes.' },
  lancer: { title: 'Lancer', glyph: 'L', hp: 24, atk: 12, def: 3, mov: 6, range: [1, 1], spd: 8,
            blurb: 'Fastest hooves on the ford. Charges first, asks questions later.' },
  archer: { title: 'Archer', glyph: 'A', hp: 20, atk: 10, def: 2, mov: 4, range: [2, 3], spd: 7,
            blurb: 'Looses ember-tipped arrows from two or three tiles away. Helpless up close.' },
  mage:   { title: 'Pyromancer', glyph: 'M', hp: 18, atk: 14, def: 1, mov: 4, range: [1, 2], spd: 6,
            blurb: 'Glass cannon of living cinders. Devastating, if kept behind the line.' },
  cleric: { title: 'Cleric', glyph: 'C', hp: 22, atk: 8, def: 3, mov: 4, range: [1, 2], spd: 6, heal: 9,
            blurb: 'Mends an adjacent ally instead of striking, or smites at short range.' },
  brute:  { title: 'Ashen Brute', glyph: 'B', hp: 34, atk: 12, def: 4, mov: 3, range: [1, 1], spd: 3,
            blurb: 'A wall of slag and spite. Slow, but it hits like a falling gate.' },
  reaver: { title: 'Ashen Reaver', glyph: 'R', hp: 24, atk: 11, def: 3, mov: 5, range: [1, 1], spd: 7,
            blurb: 'Quick blades of the Court, hunting anything that strays from the pack.' },
  hexer:  { title: 'Ashen Hexer', glyph: 'H', hp: 18, atk: 12, def: 1, mov: 4, range: [1, 2], spd: 6,
            blurb: 'Curses crackle from its staff at two tiles. Fragile if cornered.' },
  bowman: { title: 'Ashen Bowman', glyph: 'W', hp: 20, atk: 10, def: 2, mov: 4, range: [2, 3], spd: 7,
            blurb: 'Court longbow. Punishes heroes crossing open ground.' },
  warlord:{ title: 'Warlord Vesskar', glyph: 'V', hp: 40, atk: 14, def: 5, mov: 4, range: [1, 1], spd: 6,
            blurb: 'The Ashen Court\'s champion. Break him and the ford is yours.' },
};

// Starting placements, [classKey, name, col, row]. Heroes enter from the
// west bank; the Court holds the east bank and the fort road.
export const HEROES = [
  ['knight', 'Ser Branna', 1, 4],
  ['lancer', 'Tomas Vale', 1, 2],
  ['archer', 'Wren Halloway', 0, 6],
  ['mage', 'Isolde Fenn', 0, 3],
  ['cleric', 'Brother Anselm', 1, 6],
];

export const FOES = [
  ['reaver', 'Reaver Kett', 8, 2],
  ['bowman', 'Bowman Sella', 10, 1],
  ['brute', 'Brute Ghor', 9, 4],
  ['hexer', 'Hexer Marrow', 10, 6],
  ['reaver', 'Reaver Ilya', 8, 7],
  ['warlord', 'Vesskar', 11, 4],
];

export const PALETTE = {
  ally: '#57c7ff',
  allyDark: '#1d6fb8',
  enemy: '#ff5d73',
  enemyDark: '#a8233c',
  moveFill: 'rgba(87,199,255,0.34)',
  moveEdge: 'rgba(160,225,255,0.9)',
  attackFill: 'rgba(255,80,80,0.36)',
  attackEdge: 'rgba(255,170,170,0.95)',
  healFill: 'rgba(127,224,138,0.36)',
  cursor: '#ffd98a',
};
