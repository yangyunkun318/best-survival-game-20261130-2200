// Emberwood — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json, the summary the judge reads,
// using the vendored make.fun library. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// and serve the game itself with `node serve.ts` (http://localhost:8080).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The game and its screenshots go to the output directory verbatim.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps the scorer applies to a game entry: at most 4 screenshots of
// 256 KiB each, at most 993 files / 48 MiB under game/, and a 160 KiB
// dossier text budget.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Emberwood handed in: ${out}/dossier.json written.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written — buildDossier refused: ${err.message}`);
    console.error(`  (limit: ${err.limit ?? 'unknown'}; fix the files above the cap and re-run.)`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
