// TRACKSMITH KARTS — entry program (Node 22, no build step).
// Copies game/ and screenshots/ to the output directory and writes the
// dossier with the kit's buildDossier, exactly as the bounty requires.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);

if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('game/index.html missing from output');
}
console.log('TRACKSMITH KARTS: game, screenshots and dossier written to ' + out);
