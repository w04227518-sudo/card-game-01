// Moonpetal Duel — entry program for the make.fun card-game bounty.
//
// The playable game lives in game/ as plain static files (index.html plus
// ES modules under game/src/, canvas art and WebAudio sound, no libraries
// and no network). This program is the hand-in step only: it stages game/
// and screenshots/ into the output directory and asks the vendored
// make.fun library to summarise them into dossier.json for the judge.
//
// Local check (outside the grader container):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirrored from the scorer: a 160 KiB text budget shapes the dossier,
// at most four screenshots of 256 KiB each, and the game tree stays under
// 993 entries / 48 MiB with no path longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail fast with a readable line when the entry is obviously incomplete,
// instead of letting the dossier builder report it in its own terms.
function preflight(): string[] {
  const problems: string[] = [];
  const indexPage = join(root, 'game', 'index.html');
  if (!existsSync(indexPage)) problems.push('game/index.html is missing');
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const images = readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name));
    if (images.length === 0) problems.push('screenshots/ holds no PNG or JPEG');
    if (images.length > 4) problems.push(`screenshots/ holds ${images.length} images, max 4`);
    for (const name of images) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > caps.screenshots!.max_bytes) {
        problems.push(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
      }
    }
  }
  return problems;
}

function stage(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
  const shots = join(root, 'screenshots');
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(shots)) {
    cpSync(shots, join(outDir, 'screenshots'), { recursive: true });
  }
}

function handIn(): void {
  const problems = preflight();
  if (problems.length > 0) {
    for (const problem of problems) console.error(`Moonpetal Duel: ${problem}`);
    process.exitCode = 1;
    return;
  }
  stage();
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Moonpetal Duel hand-in refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  console.log('Moonpetal Duel staged: game/, screenshots/, dossier.json');
}

handIn();
