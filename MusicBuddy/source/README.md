# MusicBuddy

Scan a Spotify track or album QR card with your phone's camera and play it on the phone.
Playback stops by itself at the end of the track or album.

The app is a Vite + React PWA hosted at <https://drelz.github.io/MusicBuddy/>. It can be
installed as a full-screen standalone Android app (a Trusted Web Activity APK with no
browser UI) — see [`twa/README.md`](twa/README.md).

This `source/` folder holds the Vite project; `npm run deploy` builds it and copies the
output into `../` (the `MusicBuddy/` folder of the `drelz.github.io` site), which is what
GitHub Pages serves at `/MusicBuddy/`.

## Development

Copy `.env.example` to `.env.local` and set `VITE_SPOTIFY_CLIENT_ID` to your Spotify
developer app's client ID. The Spotify app must list `https://drelz.github.io/MusicBuddy/`
as a redirect URI.

```
npm install
npm run dev       # http://localhost:5173/MusicBuddy/
npm run build     # type-check, then build to dist/
npm run deploy    # build, then copy dist/ into ../ (GitHub Pages folder)
npm run preview   # serve dist/ at http://localhost:4173/MusicBuddy/
npm test          # vitest unit tests
npm run lint      # oxlint
```

## PWA / standalone app

- `public/manifest.webmanifest` — installable manifest (`standalone`, portrait, icons).
- `public/icons/*.png` — launcher icons, generated from `public/icon.svg` with
  `npm run icons` (uses a locally installed Chrome or Edge; set `CHROME_PATH` if needed).
- `build/serviceWorker.ts` — Vite plugin that emits `dist/sw.js` at build time with the
  precache list of the built shell, assets, and the QR decoder wasm. Navigation requests
  are network-first; same-origin assets are cache-first; all Spotify API/SDK/sign-in
  traffic is never cached.
- `src/lib/serviceWorker.ts` — registers the service worker in production builds.

## Android APK (Trusted Web Activity)

`twa/` holds the Bubblewrap configuration and release instructions. In short: deploy the
built site, publish `twa/assetlinks.json` at the root of `drelz.github.io/.well-known/`,
create a release keystore, then run `npm run apk:update` and `npm run apk:build`. Full
steps are in [`twa/README.md`](twa/README.md).
