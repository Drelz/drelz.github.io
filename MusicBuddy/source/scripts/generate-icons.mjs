// Generates the PWA/Android launcher icons in public/icons from public/icon.svg.
// Uses a locally installed Chrome or Edge in headless mode to rasterize the SVG
// so the output matches the artwork exactly. Run with: npm run icons

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iconSvgPath = path.join(root, 'public', 'icon.svg');
const outDir = path.join(root, 'public', 'icons');
const BACKGROUND = '#0c0e17';
const NOTE_PATH = /<path\b[^>]*\bd="([^"]+)"[^>]*fill="([^"]+)"/i;

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error('Could not find Chrome or Edge. Set CHROME_PATH to a Chromium-based browser binary.');
  }
  return found;
}

function renderHtml(svg, size) {
  return `<!doctype html>
<html>
<head>
<style>
  html, body { margin: 0; padding: 0; background: transparent; }
  svg { display: block; }
</style>
</head>
<body>${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>
</html>
`;
}

function svgFor({ size, maskable }) {
  const source = readFileSync(iconSvgPath, 'utf8');
  if (!maskable) {
    return source.replace('<svg ', `<svg width="${size}" height="${size}" `);
  }
  // Full-bleed background for adaptive icons; the note is kept inside the
  // central 80% safe zone so circular/squircle masks do not clip it.
  const match = source.match(NOTE_PATH);
  if (!match) throw new Error('Could not find the note <path> in public/icon.svg');
  const [, d, fill] = match;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
  <rect width="64" height="64" fill="${BACKGROUND}"/>
  <g transform="translate(14.36 9) scale(0.72)">
    <path d="${d}" fill="${fill}"/>
  </g>
</svg>`;
}

function readPngSize(file) {
  const bytes = readFileSync(file);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(signature)) {
    throw new Error(`${file} is not a PNG file`);
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function rasterize(browser, html, size, outputFile, profileDir) {
  const htmlFile = path.join(profileDir, `icon-${size}-${path.basename(outputFile)}.html`);
  writeFileSync(htmlFile, html);
  rmSync(outputFile, { force: true });
  spawnSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--force-device-scale-factor=1',
      `--window-size=${size},${size}`,
      '--default-background-color=00000000',
      `--user-data-dir=${path.join(profileDir, 'profile')}`,
      `--screenshot=${outputFile}`,
      pathToFileURL(htmlFile).href,
    ],
    { stdio: 'ignore', timeout: 30_000 },
  );
  if (!existsSync(outputFile)) {
    throw new Error(`Headless browser did not produce ${outputFile}`);
  }
  const actual = readPngSize(outputFile);
  if (actual.width !== size || actual.height !== size) {
    throw new Error(`Expected ${size}x${size}, got ${actual.width}x${actual.height} for ${outputFile}`);
  }
}

const browser = findBrowser();
mkdirSync(outDir, { recursive: true });
const tempDir = mkdtempSync(path.join(tmpdir(), 'musicbuddy-icons-'));
try {
  const targets = [
    { size: 192, maskable: false, file: 'icon-192.png' },
    { size: 512, maskable: false, file: 'icon-512.png' },
    { size: 192, maskable: true, file: 'icon-maskable-192.png' },
    { size: 512, maskable: true, file: 'icon-maskable-512.png' },
  ];
  for (const { size, maskable, file } of targets) {
    const svg = svgFor({ size, maskable });
    rasterize(browser, renderHtml(svg, size), size, path.join(outDir, file), tempDir);
    console.log(`wrote public/icons/${file} (${size}x${size})`);
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
