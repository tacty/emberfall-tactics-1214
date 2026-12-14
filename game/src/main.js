// Emberfall Tactics — game state, turn flow, input and animation.
// Player phase: select a hero, see its move ring, walk it, then strike
// or mend from the tiles its weapon reaches. Enemy phase runs the Court
// through ai.js one foe at a time so every blow is watchable. The
// ?shot= scenes stage deterministic tableaux for the entry screenshots.

import { COLS, ROWS, TILE, HEROES, FOES, PALETTE } from './config.js';
import { moveRange, pathTo, attackTiles, canStrike, terrainAt, key } from './map.js';
import { makeUnit, alive, foesOf, alliesOf, forecast, applyDamage, turnOrder } from './units.js';
import { planFoe } from './ai.js';
import { drawBoard } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

const state = {
  units: [], phase: 'title', round: 1,
  selected: null, moveTiles: null, pendingMove: null,
  cursor: null, hover: null, busy: false, over: false,
  floaters: [], embers: [],
};

function resetBattle() {
  state.units = [
    ...HEROES.map(([c, n, col, row]) => makeUnit(c, n, col, row, 'player')),
    ...FOES.map(([c, n, col, row]) => makeUnit(c, n, col, row, 'enemy')),
  ];
  state.round = 1;
  state.selected = null;
  state.moveTiles = null;
  state.pendingMove = null;
  state.over = false;
  state.busy = false;
  state.floaters = [];
  $('foe-count').textContent = String(FOES.length);
}

for (let i = 0; i < 42; i++) {
  state.embers.push({
    x: Math.random() * COLS * TILE, y: Math.random() * ROWS * TILE,
    r: 1 + Math.random() * 2.2, vy: 6 + Math.random() * 14,
    vx: -4 + Math.random() * 8, alpha: 0.25 + Math.random() * 0.5,
    seed: Math.random() * 6.28,
  });
}

const wait = ms => new Promise(r => setTimeout(r, ms));
const unitAt = (col, row) => alive(state.units).find(u => u.col === col && u.row === row);

function banner(text, ms = 1150) {
  const el = $('banner');
  el.textContent = text;
  el.classList.add('show');
  return wait(ms).then(() => el.classList.remove('show'));
}

function floater(unit, text, color, size = 30) {
  state.floaters.push({
    x: (unit.px + 0.5) * TILE, y: unit.py * TILE + 6,
    text, color, size, life: 1,
  });
}

// Walk a unit along its path tile by tile; px/py ease in the render loop.
async function walk(unit, path) {
  for (const step of path.slice(1)) {
    unit.col = step.col; unit.row = step.row;
    sfx.step();
    await wait(150);
  }
  unit.px = unit.col; unit.py = unit.row;
}

async function strike(attacker, defender) {
  attacker.lungeDir = [Math.sign(defender.col - attacker.col),
                       Math.sign(defender.row - attacker.row)];
  attacker.lunge = 1;
  const ranged = attacker.range[1] > 1 && Math.abs(defender.col - attacker.col) +
                 Math.abs(defender.row - attacker.row) > 1;
  if (attacker.classKey === 'mage' || attacker.classKey === 'hexer') sfx.spell();
  else if (ranged) sfx.arrow();
  else sfx.swing();
  await wait(190);
  const fc = forecast(attacker, defender);
  const died = applyDamage(defender, fc.dmg);
  sfx.hit();
  floater(defender, `-${fc.dmg}`, defender.side === 'player' ? '#ff8fa0' : '#ffd98a', fc.kills ? 38 : 30);
  if (died) { sfx.death(); floater(defender, 'ROUTED', '#ffb454', 24); }
  await wait(430);
  if (!died && fc.counter > 0) {
    defender.lungeDir = [Math.sign(attacker.col - defender.col),
                         Math.sign(attacker.row - defender.row)];
    defender.lunge = 1;
    sfx.swing();
    await wait(190);
    const back = applyDamage(attacker, fc.counter);
    sfx.hit();
    floater(attacker, `-${fc.counter}`, attacker.side === 'player' ? '#ff8fa0' : '#ffd98a');
    if (back) { sfx.death(); floater(attacker, 'ROUTED', '#ffb454', 24); }
    await wait(430);
  }
}

async function mend(cleric, ally) {
  const amount = Math.min(cleric.heal, ally.maxHp - ally.hp);
  ally.hp += amount;
  sfx.heal();
  floater(ally, `+${amount}`, '#7fe08a', 30);
  await wait(480);
}

function checkEnd() {
  const heroesLeft = alive(state.units).some(u => u.side === 'player');
  const foesLeft = alive(state.units).some(u => u.side === 'enemy');
  if (heroesLeft && foesLeft) return false;
  state.over = true;
  state.phase = 'over';
  const won = heroesLeft;
  if (won) sfx.victory(); else sfx.defeat();
  $('ov-sub').textContent = won ? `The ford is free · ${state.round} rounds` : 'The Court holds the ford';
  $('ov-title').innerHTML = won ? 'VICTORY' : 'DEFEAT';
  $('ov-text').textContent = won
    ? 'Vesskar\'s banner falls into the river. The Ember Ford runs clear again, and the five heroes cross into legend.'
    : 'The last hero falls on the east bank. The Ashen Court keeps its toll — this time. Rally and try the crossing again.';
  $('ov-btn').textContent = 'Play again';
  $('overlay').classList.add('show');
  refreshSidebar();
  return true;
}

// ---- sidebar ------------------------------------------------------------

function inspectHtml(unit) {
  if (!unit) return 'Select a hero to see its move and attack ranges.';
  const cover = terrainAt(unit.col, unit.row);
  return `<div class="name">${unit.name}</div>
    <div class="cls">${unit.title} · ${unit.side === 'player' ? 'Hero' : 'Ashen Court'} · ${cover.name}${cover.cover ? ` (+${cover.cover} cover)` : ''}</div>
    <div class="statgrid">
      <div><b>${unit.hp}/${unit.maxHp}</b><span>HP</span></div>
      <div><b>${unit.atk}</b><span>Attack</span></div>
      <div><b>${unit.def}</b><span>Defence</span></div>
      <div><b>${unit.mov}</b><span>Move</span></div>
    </div>
    <div style="margin-top:8px;color:var(--ink-dim)">${unit.blurb}</div>`;
}

function refreshSidebar() {
  $('phase').textContent =
    state.phase === 'player' ? 'Your move' :
    state.phase === 'enemy' ? 'Ashen Court' :
    state.phase === 'over' ? 'Battle over' : 'Emberfall';
  $('round').textContent = `ROUND ${state.round}`;
  const order = turnOrder(state.units, state.phase === 'enemy' ? 'enemy' : 'player');
  $('order').innerHTML = order.map(u => `
    <li class="${u.acted ? 'acted' : ''} ${state.selected === u ? 'active' : ''}">
      <span class="dot" style="background:${u.side === 'player' ? PALETTE.ally : PALETTE.enemy}"></span>
      <span>${u.name}</span><span class="hp">${u.hp} HP</span>
    </li>`).join('');
  $('inspect').innerHTML = inspectHtml(state.hover ?? state.selected);
  $('end-turn').disabled = state.phase !== 'player' || state.busy;
  $('end-turn').style.opacity = $('end-turn').disabled ? 0.45 : 1;
}

function showForecast(attacker, defender) {
  const fc = forecast(attacker, defender);
  const el = $('forecast');
  el.innerHTML = `<span class="hit">${attacker.name}</span> hits ${defender.name} for
    <span class="hit">${fc.dmg}</span>${fc.kills ? ' — a killing blow!' :
    fc.counter ? `, taking <span class="hit">${fc.counter}</span> back${fc.counterKills ? ' — fatal!' : ''}.`
    : ', with no counter.'}`;
  el.classList.add('show');
}
const hideForecast = () => $('forecast').classList.remove('show');

// ---- player phase -------------------------------------------------------

function select(unit) {
  state.selected = unit;
  state.pendingMove = null;
  state.moveTiles = unit ? moveRange(unit, state.units) : null;
  hideForecast();
  if (unit) sfx.select();
  refreshSidebar();
}

// After moving (or choosing to stay), the unit may strike a foe in its
// weapon ring, mend an adjacent ally (cleric), or wait. Returns the
// clickable target lists, or finishes the unit if there are none.
function targetsAfterMove(unit) {
  const foes = foesOf(unit, state.units).filter(f => canStrike(unit, f));
  const mendable = unit.heal
    ? alliesOf(unit, state.units).filter(a => a !== unit && a.hp < a.maxHp &&
        Math.abs(a.col - unit.col) + Math.abs(a.row - unit.row) === 1)
    : [];
  return { foes, mendable };
}

async function finishUnit(unit) {
  unit.acted = true;
  state.selected = null;
  state.moveTiles = null;
  state.pendingMove = null;
  hideForecast();
  refreshSidebar();
  if (checkEnd()) return;
  const heroes = alive(state.units).filter(u => u.side === 'player');
  if (heroes.every(u => u.acted)) await enemyPhase();
}

async function onTileClick(col, row) {
  if (state.phase !== 'player' || state.busy || state.over) return;
  const clicked = unitAt(col, row);
  const sel = state.selected;

  // Committing an attack or a mend after the move.
  if (sel && state.pendingMove && clicked) {
    const { foes, mendable } = targetsAfterMove(sel);
    if (foes.includes(clicked)) {
      state.busy = true; refreshSidebar();
      await strike(sel, clicked);
      state.busy = false;
      await finishUnit(sel);
      return;
    }
    if (mendable.includes(clicked)) {
      state.busy = true; refreshSidebar();
      await mend(sel, clicked);
      state.busy = false;
      await finishUnit(sel);
      return;
    }
  }

  // Choosing a destination tile for the selected hero.
  if (sel && !state.pendingMove && state.moveTiles?.has(key(col, row))) {
    const node = state.moveTiles.get(key(col, row));
    state.busy = true; refreshSidebar();
    await walk(sel, pathTo(node));
    state.busy = false;
    const { foes, mendable } = targetsAfterMove(sel);
    if (foes.length || mendable.length) {
      state.pendingMove = true;
      state.moveTiles = null;
      refreshSidebar();
    } else {
      await finishUnit(sel);
    }
    return;
  }

  // Selecting (or inspecting) a unit.
  if (clicked && clicked.side === 'player' && !clicked.acted) select(clicked);
  else if (clicked) { state.hover = clicked; refreshSidebar(); }
  else select(null);
}

// ---- enemy phase --------------------------------------------------------

async function enemyPhase() {
  state.phase = 'enemy';
  state.selected = null;
  state.moveTiles = null;
  refreshSidebar();
  sfx.foeTurn();
  await banner('ASHEN COURT');
  const foes = alive(state.units).filter(u => u.side === 'enemy')
    .sort((a, b) => b.spd - a.spd);
  for (const foe of foes) {
    if (foe.hp <= 0 || state.over) continue;
    const plan = planFoe(foe, state.units);
    state.selected = foe;
    refreshSidebar();
    await wait(260);
    if (plan.stop.col !== foe.col || plan.stop.row !== foe.row) {
      state.busy = true;
      await walk(foe, pathTo(plan.stop));
      state.busy = false;
    }
    if (plan.target && plan.target.hp > 0 && canStrike(foe, plan.target)) {
      state.busy = true;
      await strike(foe, plan.target);
      state.busy = false;
    }
    foe.acted = true;
    refreshSidebar();
    if (checkEnd()) return;
    await wait(200);
  }
  state.selected = null;
  state.round++;
  for (const u of state.units) {
    u.acted = false;
    const t = terrainAt(u.col, u.row);
    if (u.hp > 0 && t.mend && u.hp < u.maxHp) {
      const healed = Math.min(t.mend, u.maxHp - u.hp);
      u.hp += healed;
      floater(u, `+${healed}`, '#7fe08a', 24);
    }
  }
  state.phase = 'player';
  sfx.turn();
  refreshSidebar();
  await banner(`ROUND ${state.round}`, 900);
}

// ---- input --------------------------------------------------------------

function tileFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  const col = Math.floor((ev.clientX - rect.left) / rect.width * COLS);
  const row = Math.floor((ev.clientY - rect.top) / rect.height * ROWS);
  return col >= 0 && col < COLS && row >= 0 && row < ROWS ? { col, row } : null;
}

canvas.addEventListener('click', ev => {
  const t = tileFromEvent(ev);
  if (t) onTileClick(t.col, t.row);
});
canvas.addEventListener('mousemove', ev => {
  const t = tileFromEvent(ev);
  state.cursor = t;
  const hovered = t ? unitAt(t.col, t.row) : null;
  if (hovered !== state.hover) {
    state.hover = hovered;
    refreshSidebar();
  }
  // Live forecast while choosing a target.
  const sel = state.selected;
  if (sel && state.pendingMove && hovered && hovered.side === 'enemy' &&
      canStrike(sel, hovered)) showForecast(sel, hovered);
  else if (!state.pendingMove) hideForecast();
});
canvas.addEventListener('mouseleave', () => { state.cursor = null; state.hover = null; refreshSidebar(); });

$('end-turn').addEventListener('click', async () => {
  if (state.phase !== 'player' || state.busy) return;
  for (const u of alive(state.units).filter(u => u.side === 'player')) u.acted = true;
  select(null);
  await enemyPhase();
});
$('restart').addEventListener('click', () => startBattle());
$('ov-btn').addEventListener('click', () => startBattle());
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') select(null);
  if (ev.key === 'e' || ev.key === 'E') $('end-turn').click();
  if (ev.key === 'r' || ev.key === 'R') startBattle();
  if (ev.key === 'm' || ev.key === 'M') sfx.toggleMute();
});

async function startBattle() {
  resetBattle();
  $('overlay').classList.remove('show');
  state.phase = 'player';
  refreshSidebar();
  sfx.turn();
  await banner('YOUR MOVE', 1000);
}

// ---- render loop --------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const u of state.units) {
    u.px += (u.col - u.px) * Math.min(1, dt * 9);
    u.py += (u.row - u.py) * Math.min(1, dt * 9);
    u.flash = Math.max(0, u.flash - dt * 2.6);
    u.lunge = Math.max(0, u.lunge - dt * 3.4);
    if (u.dead) u.fade = Math.max(0, u.fade - dt * 1.5);
  }
  for (const f of state.floaters) { f.y -= dt * 42; f.life -= dt * 0.85; }
  state.floaters = state.floaters.filter(f => f.life > 0);
  for (const e of state.embers) {
    e.y -= e.vy * dt; e.x += e.vx * dt + Math.sin(now * 0.001 + e.seed) * 0.3;
    if (e.y < -4) { e.y = ROWS * TILE + 4; e.x = Math.random() * COLS * TILE; }
  }

  const sel = state.selected;
  const view = { selected: sel, cursor: state.cursor };
  if (sel && state.moveTiles && !state.pendingMove) {
    view.moveTiles = [...state.moveTiles.values()];
    // Attack ring preview from the selected hero's current tile.
    view.attackTiles = attackTiles(sel).filter(t => {
      const u = unitAt(t.col, t.row);
      return u && u.side !== sel.side;
    });
  }
  if (sel && state.pendingMove) {
    const { foes, mendable } = targetsAfterMove(sel);
    view.attackTiles = foes.map(f => ({ col: f.col, row: f.row }));
    view.healTiles = mendable.map(a => ({ col: a.col, row: a.row }));
  }
  drawBoard(ctx, state, view, now);
  requestAnimationFrame(frame);
}

// ---- screenshot tableaux (?shot=title|move|clash|victory) ---------------

function stageShot(name) {
  resetBattle();
  $('overlay').classList.remove('show');
  const byName = n => state.units.find(u => u.name === n);
  const place = (n, col, row, hp) => {
    const u = byName(n);
    u.col = col; u.row = row; u.px = col; u.py = row;
    if (hp) u.hp = hp;
    return u;
  };
  if (name === 'title') {
    state.phase = 'title';
    $('overlay').classList.add('show');
  } else if (name === 'move') {
    state.phase = 'player';
    place('Ser Branna', 4, 4); place('Tomas Vale', 3, 2);
    place('Wren Halloway', 2, 6); place('Isolde Fenn', 2, 3);
    place('Brother Anselm', 3, 6);
    select(byName('Tomas Vale'));
    state.cursor = { col: 5, row: 3 };
  } else if (name === 'clash') {
    state.phase = 'player';
    state.round = 3;
    place('Ser Branna', 7, 4, 24); place('Tomas Vale', 6, 2, 19);
    place('Wren Halloway', 5, 6); place('Isolde Fenn', 5, 3, 15);
    place('Brother Anselm', 6, 6);
    place('Brute Ghor', 8, 4, 21); place('Reaver Kett', 7, 2, 14);
    place('Reaver Ilya', 8, 7); place('Hexer Marrow', 9, 6);
    const branna = byName('Ser Branna');
    state.selected = branna;
    state.pendingMove = true;
    state.hover = byName('Brute Ghor');
    state.cursor = { col: 8, row: 4 };
    showForecast(branna, byName('Brute Ghor'));
    floater(byName('Reaver Kett'), '-10', '#ffd98a', 34);
    floater(byName('Brute Ghor'), '-7', '#ffd98a', 30);
  } else if (name === 'victory') {
    state.phase = 'over';
    state.round = 6;
    place('Ser Branna', 9, 4, 18); place('Tomas Vale', 10, 3, 12);
    place('Wren Halloway', 8, 6); place('Isolde Fenn', 8, 3, 9);
    place('Brother Anselm', 9, 6);
    for (const foe of state.units.filter(u => u.side === 'enemy')) {
      foe.hp = 0; foe.dead = true; foe.fade = 0;
    }
    $('ov-sub').textContent = 'The ford is free · 6 rounds';
    $('ov-title').innerHTML = 'VICTORY';
    $('ov-text').textContent =
      'Vesskar\'s banner falls into the river. The Ember Ford runs clear again, and the five heroes cross into legend.';
    $('ov-btn').textContent = 'Play again';
    $('overlay').classList.add('show');
  }
  refreshSidebar();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else { resetBattle(); state.phase = 'title'; $('overlay').classList.add('show'); refreshSidebar(); }
requestAnimationFrame(frame);
