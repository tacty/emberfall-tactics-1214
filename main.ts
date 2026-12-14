// Emberfall Tactics hand-in program (Node 22, standard library only).
// The game itself is the static site under game/ (index.html plus its ES
// modules, no library, no network). This program copies game/ and
// screenshots/ beside this file into /output and writes the judge's
// dossier.json with the vendored make.fun library, refusing loudly with
// every cap the entry breaks instead of failing on the first one.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of refusalLines(out, caps)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// Walk game/ and screenshots/ the way buildDossier does and list every
// refusal at once, so one local run shows all the fixes an entry needs.
function refusalLines(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const isDir = (p: string) => { try { return lstatSync(p).isDirectory(); } catch { return false; } };
  const list = (p: string) => { try { return readdirSync(p, { withFileTypes: true }); } catch { return []; } };

  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0, bytes = 0, hasIndex = false;
    const stack = [''];
    while (stack.length) {
      const rel = stack.pop()!;
      for (const e of list(rel === '' ? gameDir : join(gameDir, rel))) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        entries++;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          found.push(`dossier cap: game/${path} path too long`);
        }
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') {
            hasIndex = true;
            if (st.size > INDEX_HTML_MAX_BYTES) found.push('dossier cap: game/index.html over 1 MiB');
          }
        } else found.push(`dossier: game/${path} is a link or special file`);
      }
    }
    if (entries > (caps.game_max_files ?? 993)) found.push(`dossier cap: game/ has ${entries} entries`);
    if (bytes > (caps.game_max_bytes ?? 50331648)) found.push(`dossier cap: game/ is ${bytes} bytes`);
    if (!hasIndex) found.push('dossier: game/index.html is missing');
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
  } else {
    const shots = list(shotsDir).filter(e => e.isFile() && !e.name.startsWith('.')).map(e => e.name).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name} bad name`);
      if (lstatSync(path).size > maxShotBytes) found.push(`dossier cap: screenshots/${name} over ${maxShotBytes} bytes`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const png = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const jpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!png && !jpg) found.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return found;
}
