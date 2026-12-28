import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderServiceWorker } from '../build/serviceWorker';

const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as {
  start_url: string;
  scope: string;
  display: string;
  theme_color: string;
  background_color: string;
  orientation: string;
  icons: { src: string; sizes: string; type: string; purpose: string }[];
};

const twaManifest = JSON.parse(readFileSync('twa/twa-manifest.json', 'utf8')) as Record<string, unknown>;
const assetLinks = JSON.parse(readFileSync('twa/assetlinks.json', 'utf8')) as {
  relation: string[];
  target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] };
}[];

function pngSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('web manifest', () => {
  it('is standalone, portrait, and scoped to the GitHub Pages sub-folder', () => {
    expect(manifest.start_url).toBe('/MusicBuddy/');
    expect(manifest.scope).toBe('/MusicBuddy/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.orientation).toBe('portrait');
    expect(manifest.theme_color).toBe('#0c0e17');
    expect(manifest.background_color).toBe('#0c0e17');
  });

  it('declares any and maskable PNG icons at 192 and 512 that exist with matching sizes', () => {
    const declared = new Set(manifest.icons.map((icon) => `${icon.sizes}:${icon.purpose}`));
    expect(declared).toContain('192x192:any');
    expect(declared).toContain('512x512:any');
    expect(declared).toContain('192x192:maskable');
    expect(declared).toContain('512x512:maskable');

    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png');
      const file = `public/${icon.src}`;
      expect(existsSync(file), file).toBe(true);
      const [width, height] = icon.sizes.split('x').map(Number);
      expect(pngSize(file)).toEqual({ width, height });
    }
  });
});

describe('index.html', () => {
  const html = readFileSync('index.html', 'utf8');

  it('links the manifest and declares standalone/theme metadata', () => {
    expect(html).toContain('rel="manifest" href="./manifest.webmanifest"');
    expect(html).toContain('name="mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="theme-color" content="#0c0e17"');
  });
});

describe('service worker', () => {
  const source = renderServiceWorker(['./index.html', './assets/app.js'], 'musicbuddy-precache-test');

  it('precaches the shell and uses the hashed cache name', () => {
    expect(source).toContain('const CACHE_NAME = "musicbuddy-precache-test"');
    expect(source).toContain('"./index.html"');
    expect(source).toContain('"./assets/app.js"');
  });

  it('ignores cross-origin Spotify SDK, API, and sign-in traffic', () => {
    expect(source).toContain('if (new URL(request.url).origin !== self.location.origin) return;');
  });

  it('uses network-first navigation with a cached shell fallback', () => {
    expect(source).toContain("if (request.mode === 'navigate')");
    expect(source).toContain('await caches.match(INDEX_URL)');
  });
});

describe('TWA configuration', () => {
  it('matches the deployed site and web manifest', () => {
    expect(twaManifest.host).toBe('drelz.github.io');
    expect(twaManifest.startUrl).toBe(manifest.start_url);
    expect(twaManifest.webManifestUrl).toBe('https://drelz.github.io/MusicBuddy/manifest.webmanifest');
    expect(twaManifest.iconUrl).toBe('https://drelz.github.io/MusicBuddy/icons/icon-512.png');
    expect(twaManifest.maskableIconUrl).toBe(
      'https://drelz.github.io/MusicBuddy/icons/icon-maskable-512.png',
    );
    expect(twaManifest.display).toBe('standalone');
    expect(twaManifest.fallbackType).toBe('customtabs');
  });

  it('has an asset links template for the same package', () => {
    expect(assetLinks).toHaveLength(1);
    expect(assetLinks[0].relation).toEqual(['delegate_permission/common.handle_all_urls']);
    expect(assetLinks[0].target.namespace).toBe('android_app');
    expect(assetLinks[0].target.package_name).toBe(twaManifest.packageId);
    expect(assetLinks[0].target.sha256_cert_fingerprints).toHaveLength(1);
  });
});
