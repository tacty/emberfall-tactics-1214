// The Ember Ford battlefield: a river split by one bridge, cinderwood on
// both banks, an old fort commanding the east road. Also owns every
// grid query — movement ranges (Dijkstra over terrain costs), attack
// ranges (Manhattan ring) and path reconstruction for the walk animation.

import { COLS, ROWS, TERRAIN } from './config.js';

const MAP_ROWS = [
  '..ff..w..f..',
  '.f....w...f.',
  '....mmw..f..',
  '..f...w.....',
  '......b..F..',
  '.f....w..rr.',
  '...f..w..r..',
  '..f...w...f.',
  '....mmw..f..',
];

export const tileAt = (col, row) => MAP_ROWS[row][col];
export const terrainAt = (col, row) => TERRAIN[tileAt(col, row)];
export const inBounds = (col, row) => col >= 0 && col < COLS && row >= 0 && row < ROWS;
export const key = (col, row) => `${col},${row}`;
export const manhattan = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Every tile `unit` can end its move on, with the cheapest path to each.
// Allies may be passed through but not stopped on; enemies block outright.
export function moveRange(unit, units) {
  const occupied = new Map(units.filter(u => u.hp > 0).map(u => [key(u.col, u.row), u]));
  const best = new Map([[key(unit.col, unit.row), { col: unit.col, row: unit.row, cost: 0, from: null }]]);
  const frontier = [...best.values()];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dc, dr] of DIRS) {
      const col = cur.col + dc, row = cur.row + dr;
      if (!inBounds(col, row)) continue;
      const step = terrainAt(col, row).cost;
      if (!Number.isFinite(step)) continue;
      const blocker = occupied.get(key(col, row));
      if (blocker && blocker.side !== unit.side) continue;
      const cost = cur.cost + step;
      if (cost > unit.mov) continue;
      const seen = best.get(key(col, row));
      if (seen && seen.cost <= cost) continue;
      const node = { col, row, cost, from: cur };
      best.set(key(col, row), node);
      frontier.push(node);
    }
  }
  // Stopping tiles: reachable, and not held by someone else.
  const stops = new Map();
  for (const node of best.values()) {
    const holder = occupied.get(key(node.col, node.row));
    if (!holder || holder === unit) stops.set(key(node.col, node.row), node);
  }
  return stops;
}

export function pathTo(node) {
  const path = [];
  for (let n = node; n; n = n.from) path.unshift({ col: n.col, row: n.row });
  return path;
}

// Tiles a unit standing at (col,row) could strike with its weapon ring.
export function attackTiles(unit, col = unit.col, row = unit.row) {
  const [lo, hi] = unit.range;
  const tiles = [];
  for (let dc = -hi; dc <= hi; dc++) {
    for (let dr = -hi; dr <= hi; dr++) {
      const dist = Math.abs(dc) + Math.abs(dr);
      if (dist < lo || dist > hi) continue;
      const c = col + dc, r = row + dr;
      if (inBounds(c, r)) tiles.push({ col: c, row: r });
    }
  }
  return tiles;
}

export const canStrike = (unit, target, from = unit) => {
  const dist = Math.abs(from.col - target.col) + Math.abs(from.row - target.row);
  return dist >= unit.range[0] && dist <= unit.range[1];
};
