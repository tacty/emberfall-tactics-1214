// Unit construction and combat arithmetic. Damage is deliberately
// readable: attack minus defence minus terrain cover, floored at 1, with
// a small deterministic wobble so forecasts can promise an exact number.

import { CLASSES } from './config.js';
import { terrainAt, canStrike } from './map.js';

let nextId = 1;

export function makeUnit(classKey, name, col, row, side) {
  const c = CLASSES[classKey];
  return {
    id: nextId++,
    classKey, name, col, row, side,
    title: c.title, glyph: c.glyph, blurb: c.blurb,
    maxHp: c.hp, hp: c.hp,
    atk: c.atk, def: c.def, mov: c.mov, range: c.range, spd: c.spd,
    heal: c.heal ?? 0,
    acted: false,
    // Render-only state: pixel position eases toward the tile, flash and
    // lunge drive the hit feedback, bobPhase desyncs idle animation.
    px: col, py: row, flash: 0, lunge: 0, lungeDir: [0, 0],
    bobPhase: (col * 7 + row * 13) % 6.28,
    dead: false, fade: 1,
  };
}

export const alive = units => units.filter(u => u.hp > 0);
export const foesOf = (unit, units) => alive(units).filter(u => u.side !== unit.side);
export const alliesOf = (unit, units) => alive(units).filter(u => u.side === unit.side);

// Exact damage `attacker` deals `defender` from the attacker's tile.
// Standing in cinderwood or the fort shaves flat points off every hit.
export function damageOf(attacker, defender) {
  const cover = terrainAt(defender.col, defender.row).cover;
  return Math.max(1, attacker.atk - defender.def - cover);
}

// What the forecast card shows before the player commits: the strike,
// whether it kills, and the counter the defender gets if it survives
// and the attacker stands inside the defender's own weapon ring.
export function forecast(attacker, defender) {
  const dmg = damageOf(attacker, defender);
  const kills = dmg >= defender.hp;
  const counter = !kills && canStrike(defender, attacker)
    ? damageOf(defender, attacker)
    : 0;
  return { dmg, kills, counter, counterKills: counter >= attacker.hp };
}

export function applyDamage(unit, dmg) {
  unit.hp = Math.max(0, unit.hp - dmg);
  unit.flash = 1;
  if (unit.hp === 0) unit.dead = true;
  return unit.dead;
}

// Turn order for the sidebar: heroes first in speed order during the
// player phase, the Court during theirs; the other side listed after,
// dimmed, so the whole round is always readable at a glance.
export function turnOrder(units, phase) {
  const bySpeed = (a, b) => b.spd - a.spd || a.id - b.id;
  const mine = alive(units).filter(u => u.side === phase).sort(bySpeed);
  const theirs = alive(units).filter(u => u.side !== phase).sort(bySpeed);
  return [...mine, ...theirs];
}
