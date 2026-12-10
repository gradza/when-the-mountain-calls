// When the Mountain Calls — the entry program (Node 22, standard library
// only). It hands the game in: copies this directory's game/ (plain static
// files a desktop browser loads offline) and screenshots/ (3 or 4 PNG or
// JPEG renders of the game, the first by name the cover) to /output, then
// writes /output/dossier.json with the vendored make.fun library.
//
// The program runs twice and both runs must write the same bytes: the
// inputs are fixed files, so the outputs are byte-identical by
// construction. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this competition: the source text is capped at
// 160 KiB, at most 4 screenshots of at most 256 KiB each, at most 993
// files in game/ totalling at most 48 MiB, every game/ path at most
// 1000 bytes. buildDossier refuses anything past them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier names the first refusal itself: print it and fail, so
    // the problem is read locally before the entry is ever submitted.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
