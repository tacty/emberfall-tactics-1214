// The Ashen Court's brain. Each foe scores every (move tile, target)
// pairing it can reach this turn: damage dealt, a fat bonus for a kill,
// cover on the tile it ends on, and a penalty for ending inside several
// heroes' reach. With nobody in range it advances toward the nearest
// hero, preferring ground that keeps it out of archer sightlines.

import { moveRange, canStrike, manhattan } from './map.js';
import { terrainAt } from './map.js';
import { damageOf, foesOf } from './units.js';

export function planFoe(unit, units) {
  const heroes = foesOf(unit, units);
  const stops = [...moveRange(unit, units).values()];
  let best = null;

  for (const stop of stops) {
    const cover = terrainAt(stop.col, stop.row).cover;
    for (const hero of heroes) {
      if (!canStrike(unit, hero, stop)) continue;
      const dmg = damageOf(unit, hero);
      const kill = dmg >= hero.hp;
      const counter = !kill && canStrike(hero, unit, hero) &&
        Math.abs(hero.col - stop.col) + Math.abs(hero.row - stop.row) >= hero.range[0] &&
        Math.abs(hero.col - stop.col) + Math.abs(hero.row - stop.row) <= hero.range[1]
        ? damageOf(hero, unit) : 0;
      // Exposure: heroes who could hit this tile next turn.
      const exposure = heroes.filter(h =>
        manhattan(h, stop) <= h.mov + h.range[1]).length;
      const score = dmg * 3 + (kill ? 60 : 0) + cover * 4
        - counter * 1.6 - exposure * 2.5 - stop.cost * 0.4;
      if (!best || score > best.score) best = { stop, target: hero, score };
    }
  }
  if (best) return best;

  // Nobody reachable: close the distance, favouring cover and keeping
  // the warlord a step behind his screen.
  let advance = null;
  for (const stop of stops) {
    const nearest = Math.min(...heroes.map(h => manhattan(h, stop)));
    const cover = terrainAt(stop.col, stop.row).cover;
    const caution = unit.classKey === 'warlord' && nearest <= 2 ? 6 : 0;
    const score = -nearest * 5 + cover * 3 - stop.cost * 0.3 - caution;
    if (!advance || score > advance.score) advance = { stop, target: null, score };
  }
  return advance;
}
