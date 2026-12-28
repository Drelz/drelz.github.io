// Copies the built site from dist/ to the MusicBuddy folder in drelz.github.io
// (the parent of this source folder) so GitHub Pages serves /MusicBuddy/.
// Run with: npm run deploy   (builds first, then calls this script)

import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const deployDir = path.resolve(root, '..');

if (!existsSync(path.join(distDir, 'index.html'))) {
  throw new Error('dist/index.html is missing. Run npm run build first.');
}

// Remove only previously deployed artifacts, leaving the source/ folder intact.
const artifacts = ['assets', 'icons', 'index.html', 'favicon.svg', 'icon.svg', 'manifest.webmanifest', 'sw.js'];
for (const name of artifacts) {
  rmSync(path.join(deployDir, name), { recursive: true, force: true });
}

for (const name of readdirSync(distDir)) {
  cpSync(path.join(distDir, name), path.join(deployDir, name), { recursive: true });
}

console.log(`Deployed ${distDir} -> ${deployDir}`);
