// All canvas drawing. Terrain is painted tile by tile with seeded detail
// (grass tufts, cinder pines, river sparkle) so the map reads rich at a
// glance; units are little vector figures — cloak, hood, weapon, team
// banner — with HP bars, acted greying and hit flashes. Range overlays,
// the cursor, floating damage numbers and ember particles live here too.

import { COLS, ROWS, TILE, PALETTE } from './config.js';
import { tileAt, key } from './map.js';

// Deterministic per-tile noise so detail never shimmers between frames.
function hash(col, row, salt = 0) {
  let h = (col * 374761393 + row * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

const TILE_FILL = {
  '.': ['#7d9b4e', '#74924a'],
  'f': ['#4d7038', '#456636'],
  'r': ['#9a8a72', '#8f7f68'],
  'F': ['#8d7d63', '#7e6f57'],
  'b': ['#a08b6d', '#94805f'],
  'm': ['#6e6478', '#625870'],
  'w': ['#2e6f9e', '#2a6694'],
};

function drawTile(ctx, col, row, time) {
  const x = col * TILE, y = row * TILE, t = tileAt(col, row);
  const [a, b] = TILE_FILL[t];
  ctx.fillStyle = (col + row) % 2 ? a : b;
  ctx.fillRect(x, y, TILE, TILE);

  if (t === '.' || t === 'f') {
    // Grass tufts and scattered ember motes.
    ctx.strokeStyle = 'rgba(46,74,30,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const gx = x + 6 + hash(col, row, i) * (TILE - 12);
      const gy = y + 10 + hash(col, row, i + 9) * (TILE - 16);
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.5, gy - 6);
      ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4.5, gy - 7);
      ctx.stroke();
    }
    if (hash(col, row, 31) > 0.72) {
      ctx.fillStyle = 'rgba(255,170,80,0.5)';
      ctx.beginPath();
      ctx.arc(x + 12 + hash(col, row, 32) * 40, y + 12 + hash(col, row, 33) * 40, 1.8, 0, 6.29);
      ctx.fill();
    }
  }
  if (t === 'f') {
    // Cinder pines: layered triangles with ember-lit tips.
    for (const [ox, oy, s] of [[16, 30, 1], [42, 22, 0.8], [30, 46, 0.66]]) {
      const px = x + ox, py = y + oy;
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(px - 2, py + 12 * s, 4, 8 * s);
      for (let layer = 0; layer < 3; layer++) {
        const w = (26 - layer * 6) * s, top = py - 16 * s + layer * 9 * s;
        ctx.fillStyle = ['#2c5226', '#356331', '#3f7539'][layer];
        ctx.beginPath();
        ctx.moveTo(px - w / 2, top + 16 * s);
        ctx.lineTo(px, top);
        ctx.lineTo(px + w / 2, top + 16 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,150,60,0.85)';
      ctx.beginPath(); ctx.arc(px, py - 17 * s, 2.1, 0, 6.29); ctx.fill();
    }
  }
  if (t === 'm') {
    for (const [ox, s] of [[18, 1], [44, 0.72]]) {
      const px = x + ox, base = y + TILE - 6, peak = y + 8 + (1 - s) * 16;
      ctx.fillStyle = '#574d66';
      ctx.beginPath();
      ctx.moveTo(px - 22 * s, base); ctx.lineTo(px, peak); ctx.lineTo(px + 22 * s, base);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7d7191';
      ctx.beginPath();
      ctx.moveTo(px, peak); ctx.lineTo(px + 22 * s, base); ctx.lineTo(px + 4 * s, base);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e9e2f2';
      ctx.beginPath();
      ctx.moveTo(px - 7 * s, peak + 13 * s); ctx.lineTo(px, peak); ctx.lineTo(px + 7 * s, peak + 13 * s);
      ctx.lineTo(px + 2 * s, peak + 10 * s); ctx.lineTo(px - 2 * s, peak + 12 * s);
      ctx.closePath(); ctx.fill();
    }
  }
  if (t === 'w') {
    ctx.strokeStyle = 'rgba(190,230,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = y + 14 + i * 18 + Math.sin(time * 0.0016 + col + i * 2) * 2.5;
      ctx.beginPath();
      for (let wx = 0; wx <= TILE; wx += 8) {
        const yy = wy + Math.sin((wx + col * TILE) * 0.09 + time * 0.002) * 2.2;
        wx === 0 ? ctx.moveTo(x + wx, yy) : ctx.lineTo(x + wx, yy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,190,110,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + TILE / 2, y + TILE / 2, 16, 5, 0, 0, 6.29);
    ctx.fill();
  }
  if (t === 'b') {
    ctx.fillStyle = '#7c6a4f';
    ctx.fillRect(x, y + 6, TILE, 5); ctx.fillRect(x, y + TILE - 11, TILE, 5);
    ctx.strokeStyle = 'rgba(60,45,28,0.6)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 16, y + 8); ctx.lineTo(x + i * 16, y + TILE - 8); ctx.stroke();
    }
  }
  if (t === 'r' || t === 'F') {
    ctx.strokeStyle = 'rgba(70,58,40,0.45)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 3.5, y + 3.5, TILE - 7, TILE - 7);
    ctx.beginPath();
    ctx.moveTo(x + TILE / 2, y + 3); ctx.lineTo(x + TILE / 2, y + TILE - 3);
    ctx.moveTo(x + 3, y + TILE / 2); ctx.lineTo(x + TILE - 3, y + TILE / 2);
    ctx.stroke();
  }
  if (t === 'F') {
    // Fort walls and a pennant, so the strongpoint reads instantly.
    ctx.fillStyle = '#6d5c44';
    ctx.fillRect(x + 4, y + 4, TILE - 8, 9);
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 6 + i * 15, y + 1, 8, 7);
    ctx.strokeStyle = '#3d2f1c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + TILE / 2, y + 34); ctx.lineTo(x + TILE / 2, y + 8); ctx.stroke();
    ctx.fillStyle = '#ffb454';
    ctx.beginPath();
    ctx.moveTo(x + TILE / 2, y + 8); ctx.lineTo(x + TILE / 2 + 17, y + 13); ctx.lineTo(x + TILE / 2, y + 19);
    ctx.closePath(); ctx.fill();
  }
}

function drawOverlays(ctx, view) {
  const paint = (tiles, fill, edge) => {
    for (const t of tiles) {
      const x = t.col * TILE, y = t.row * TILE;
      ctx.fillStyle = fill;
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = edge; ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
    }
  };
  if (view.moveTiles) paint(view.moveTiles, PALETTE.moveFill, PALETTE.moveEdge);
  if (view.attackTiles) paint(view.attackTiles, PALETTE.attackFill, PALETTE.attackEdge);
  if (view.healTiles) paint(view.healTiles, PALETTE.healFill, 'rgba(190,255,200,0.95)');
  if (view.cursor) {
    const x = view.cursor.col * TILE, y = view.cursor.row * TILE;
    ctx.strokeStyle = PALETTE.cursor; ctx.lineWidth = 3;
    const L = 15, o = 3;
    ctx.beginPath();
    for (const [cx, cy, dx, dy] of [[x + o, y + o, 1, 1], [x + TILE - o, y + o, -1, 1],
                                    [x + o, y + TILE - o, 1, -1], [x + TILE - o, y + TILE - o, -1, -1]]) {
      ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L);
    }
    ctx.stroke();
  }
}

// One little figure: shadow, cloak in team colours, hood, face, weapon by
// class, team banner disc, HP bar. Acted units grey out; the selected
// unit gets a golden ring; flashes whiten the whole figure.
function drawUnit(ctx, unit, time, selected) {
  const cx = (unit.px + 0.5) * TILE;
  const bob = Math.sin(time * 0.003 + unit.bobPhase) * 1.6;
  const lungeX = unit.lungeDir[0] * unit.lunge * 14;
  const lungeY = unit.lungeDir[1] * unit.lunge * 14;
  const cy = (unit.py + 0.62) * TILE + bob + lungeY;
  const x = cx + lungeX;
  const ally = unit.side === 'player';
  const main = ally ? PALETTE.ally : PALETTE.enemy;
  const dark = ally ? PALETTE.allyDark : PALETTE.enemyDark;

  ctx.save();
  ctx.globalAlpha = unit.fade;
  if (unit.acted && !unit.dead) ctx.filter = 'saturate(0.35) brightness(0.82)';

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(cx, (unit.py + 0.86) * TILE, 17, 6, 0, 0, 6.29); ctx.fill();

  if (selected) {
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, (unit.py + 0.86) * TILE, 23, 9, 0, 0, 6.29); ctx.stroke();
  }

  // Cloak body.
  const cloak = ctx.createLinearGradient(x, cy - 26, x, cy + 20);
  cloak.addColorStop(0, main); cloak.addColorStop(1, dark);
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 15, cy + 19);
  ctx.quadraticCurveTo(x - 16, cy - 12, x - 8, cy - 20);
  ctx.lineTo(x + 8, cy - 20);
  ctx.quadraticCurveTo(x + 16, cy - 12, x + 15, cy + 19);
  ctx.quadraticCurveTo(x, cy + 24, x - 15, cy + 19);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();

  // Belt and clasp.
  ctx.fillStyle = 'rgba(30,20,10,0.75)';
  ctx.fillRect(x - 12, cy + 4, 24, 4.5);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(x, cy + 6.2, 3, 0, 6.29); ctx.fill();

  // Hood and face.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(x, cy - 24, 11.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(x, cy - 22, 8.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2b1c10';
  ctx.beginPath();
  ctx.arc(x - 3.1, cy - 22.5, 1.35, 0, 6.29);
  ctx.arc(x + 3.1, cy - 22.5, 1.35, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#2b1c10'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x, cy - 18.6, 3.2, 0.25, Math.PI - 0.25); ctx.stroke();
  // Hood peak in team colour.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(x - 11, cy - 26); ctx.quadraticCurveTo(x, cy - 40, x + 11, cy - 26);
  ctx.quadraticCurveTo(x, cy - 31, x - 11, cy - 26);
  ctx.closePath(); ctx.fill();

  drawWeapon(ctx, unit, x, cy, ally);
  ctx.restore();

  // HP bar (never greyed, so the board state stays readable).
  ctx.save();
  ctx.globalAlpha = unit.fade;
  const bw = 40, bx = cx - bw / 2, by = (unit.py + 0.06) * TILE;
  ctx.fillStyle = 'rgba(8,6,16,0.78)';
  ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, 8, 4); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#7fe08a' : frac > 0.25 ? '#ffb454' : '#ff5d73';
  if (frac > 0) { ctx.beginPath(); ctx.roundRect(bx, by, bw * frac, 5, 2.5); ctx.fill(); }
  ctx.restore();

  if (unit.flash > 0) {
    ctx.save();
    ctx.globalAlpha = unit.flash * 0.65;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x, cy - 6, 19, 27, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }
}

function drawWeapon(ctx, unit, x, cy, ally) {
  const steel = '#dfe7f2', wood = '#7a5230';
  ctx.lineCap = 'round';
  switch (unit.classKey) {
    case 'knight': case 'warlord': case 'brute': {
      // Sword raised, shield on the other arm.
      ctx.strokeStyle = steel; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(x + 13, cy - 4); ctx.lineTo(x + 24, cy - 26); ctx.stroke();
      ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 10, cy - 9); ctx.lineTo(x + 17, cy - 2); ctx.stroke();
      ctx.fillStyle = ally ? '#2b6ea8' : '#8c2438';
      ctx.beginPath();
      ctx.moveTo(x - 21, cy - 12); ctx.lineTo(x - 9, cy - 12); ctx.lineTo(x - 9, cy + 4);
      ctx.quadraticCurveTo(x - 15, cy + 13, x - 21, cy + 4);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.8; ctx.stroke();
      break;
    }
    case 'lancer': case 'reaver': {
      ctx.strokeStyle = wood; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x + 16, cy + 14); ctx.lineTo(x + 22, cy - 34); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath();
      ctx.moveTo(x + 22, cy - 44); ctx.lineTo(x + 27, cy - 30); ctx.lineTo(x + 18, cy - 31);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = ally ? '#57c7ff' : '#ff5d73';
      ctx.beginPath();
      ctx.moveTo(x + 21, cy - 32); ctx.lineTo(x + 33, cy - 27); ctx.lineTo(x + 21, cy - 22);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'archer': case 'bowman': {
      ctx.strokeStyle = wood; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(x + 15, cy - 8, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = 1.3;
      const a1 = -1.25, a2 = 1.25;
      ctx.beginPath();
      ctx.moveTo(x + 15 + Math.cos(a1) * 17, cy - 8 + Math.sin(a1) * 17);
      ctx.lineTo(x + 15 + Math.cos(a2) * 17, cy - 8 + Math.sin(a2) * 17);
      ctx.stroke();
      ctx.strokeStyle = steel; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x + 6, cy - 8); ctx.lineTo(x + 27, cy - 8); ctx.stroke();
      break;
    }
    case 'mage': case 'hexer': {
      ctx.strokeStyle = wood; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x + 15, cy + 16); ctx.lineTo(x + 19, cy - 26); ctx.stroke();
      const glow = ctx.createRadialGradient(x + 20, cy - 31, 1, x + 20, cy - 31, 13);
      glow.addColorStop(0, 'rgba(255,220,150,0.95)');
      glow.addColorStop(0.4, 'rgba(255,140,60,0.75)');
      glow.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x + 20, cy - 31, 13, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(x + 20, cy - 31, 4.2, 0, 6.29); ctx.fill();
      break;
    }
    case 'cleric': {
      ctx.strokeStyle = wood; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x + 15, cy + 16); ctx.lineTo(x + 18, cy - 24); ctx.stroke();
      ctx.fillStyle = '#ffe9b0';
      ctx.fillRect(x + 15.5, cy - 36, 5, 15);
      ctx.fillRect(x + 10.5, cy - 31, 15, 5);
      break;
    }
  }
}

// Floating combat text and drifting embers, advanced by main.js.
export function drawEffects(ctx, floaters, embers, time) {
  for (const e of embers) {
    ctx.save();
    ctx.globalAlpha = e.alpha * (0.55 + 0.45 * Math.sin(time * 0.004 + e.seed));
    ctx.fillStyle = '#ffb454';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `800 ${f.size}px "Trebuchet MS", sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,10,4,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

export function drawBoard(ctx, state, view, time) {
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) drawTile(ctx, col, row, time);

  // Grid lines, soft enough to keep the painting feel.
  ctx.strokeStyle = 'rgba(20,26,14,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < COLS; c++) { ctx.moveTo(c * TILE, 0); ctx.lineTo(c * TILE, ROWS * TILE); }
  for (let r = 1; r < ROWS; r++) { ctx.moveTo(0, r * TILE); ctx.lineTo(COLS * TILE, r * TILE); }
  ctx.stroke();

  drawOverlays(ctx, view);

  const sorted = [...state.units].sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    if (unit.fade <= 0) continue;
    drawUnit(ctx, unit, time, view.selected === unit);
  }
  drawEffects(ctx, state.floaters, state.embers, time);

  // Vignette to seat the board in the page.
  const v = ctx.createRadialGradient(COLS * TILE / 2, ROWS * TILE / 2, 260,
                                     COLS * TILE / 2, ROWS * TILE / 2, 620);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(10,6,20,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
}

export { key };
