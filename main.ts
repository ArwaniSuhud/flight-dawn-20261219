// main.ts — hands Dawn Courier to the grader.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier.
// Node 22 standard library only; deterministic byte-for-byte output.

import { cpSync, mkdirSync, readdirSync, statSync, chmodSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

process.umask(0o022);

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTreeIntoOutput(sourceName: string): void {
  const sourceDir = join(repoRoot, sourceName);
  const targetDir = join(outputDir, sourceName);
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true, force: true });
}

// Normalise only the entries inside dir, never dir itself: in the grader
// the output directory is a root-owned 0777 mount and chmod on it by the
// unprivileged run user fails with EPERM. Everything we created inside it
// is ours, so those chmods succeed.
function normaliseModes(dir: string): void {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      normaliseModes(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

mkdirSync(outputDir, { recursive: true });
copyTreeIntoOutput("game");
copyTreeIntoOutput("screenshots");

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

// Write directly to the final path (no temp file + rename: /output may
// be a different filesystem), then set the mode explicitly.
const dossierPath = join(outputDir, "dossier.json");
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);

normaliseModes(outputDir);
