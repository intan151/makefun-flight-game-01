// SKY COURIER — a best-flight-game entry (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files, in all, or a path under game/ over 1000 bytes: game/
// counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json).
const DOSSIER_OPTIONS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const dossierBytes = Buffer.from(buildDossier(out, DOSSIER_OPTIONS));
writeFileSync(join(out, 'dossier.json'), dossierBytes);

// Self-check gate: the dossier is rebuilt from a fresh scratch copy of
// game/ + screenshots/ and must match the bytes just written, so a silent
// write failure can never ship a stale dossier. This check reads only; the
// output bytes do not change. (buildDossier returns a Uint8Array, so
// compare byte buffers, not the values' string forms.)
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const scratch = mkdtempSync(join(tmpdir(), 'sky-courier-check-'));
try {
  cpSync(join(here, 'game'), join(scratch, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(scratch, 'screenshots'), { recursive: true });
  const rebuiltBytes = Buffer.from(buildDossier(scratch, DOSSIER_OPTIONS));
  if (!rebuiltBytes.equals(dossierBytes)) {
    throw new Error('dossier self-check failed: rebuilt dossier differs from written bytes');
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
const written = readFileSync(join(out, 'dossier.json'));
if (!written.equals(dossierBytes)) {
  throw new Error('dossier self-check failed: dossier.json on disk differs from built bytes');
}

// One line on stderr so a local run says what it handed in; the files in
// /output are untouched by this line.
console.error(
  `sky-courier: game/ + 4 screenshots + dossier.json (${dossierBytes.length} bytes) written to ${out}`,
);
