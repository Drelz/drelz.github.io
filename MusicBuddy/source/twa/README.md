# MusicBuddy — Android standalone app (TWA)

The app can be installed on Android as a **Trusted Web Activity (TWA)** APK. It opens
`https://drelz.github.io/MusicBuddy/` in full-screen Chrome with no address bar, tabs,
or browser controls. Because it runs in real Chrome (not an embedded WebView), the Spotify
Web Playback SDK, camera QR scanning, and Wake Lock work the same as in the browser.

The TWA does not contain the app itself; it is a shell that loads the live GitHub Pages
site. Every time the site is updated and deployed, installed apps pick up the change on
their next launch. Only rebuild the APK when the app name, icon, package ID, start URL, or
signing key changes.

## Files

| File | Purpose |
| --- | --- |
| `twa-manifest.json` | Bubblewrap project configuration (committed). |
| `assetlinks.json` | Template for `https://drelz.github.io/.well-known/assetlinks.json`. |

Everything else in this folder (`app/`, `gradle/`, `build.gradle`, `gradlew`, keystore,
APKs/AABs, `manifest-checksum.txt`) is generated or secret and is ignored by git.

## Prerequisites

- The PWA is deployed at `https://drelz.github.io/MusicBuddy/` (run `npm run deploy` from
  `source/`, which builds and publishes to the parent `MusicBuddy/` folder).
- Control of the `drelz.github.io` repository, to publish `/.well-known/assetlinks.json`.
- **JDK 17** and the Android SDK command-line tools. The first Bubblewrap run can download
  them for you; follow its prompts.
- A release signing keystore, generated once and kept safe (never committed).

## One-time setup

### 1. Deploy the site and verify the manifest

```
npm run deploy
```

Confirm this loads:
`https://drelz.github.io/MusicBuddy/manifest.webmanifest`

### 2. Create the release keystore

From this `twa/` folder, using JDK 17's `keytool`:

```
keytool -genkeypair -v -keystore android.keystore -alias android -keyalg RSA -keysize 2048 -validity 10000
```

The key must be reused for every future build. If it is lost or replaced, Chrome no longer
trusts the app and the URL bar comes back until `assetlinks.json` is updated.

### 3. Get the certificate fingerprint

```
keytool -list -v -keystore android.keystore -alias android
```

Copy the `SHA256:` value (colon-separated hex). It is the fingerprint to paste below.

For testing debug builds too, add the debug keystore's fingerprint
(`%USERPROFILE%\.android\debug.keystore`, alias `androiddebugkey`, password `android`)
as an extra entry in `sha256_cert_fingerprints`.

### 4. Publish Digital Asset Links

Replace `REPLACE_WITH_RELEASE_SHA256_FINGERPRINT` in `assetlinks.json` with the
fingerprint, then copy the file to the **root** of the GitHub Pages site:

```
drelz.github.io/.well-known/assetlinks.json
```

Add an empty `.nojekyll` file at the root of the `drelz.github.io` repository if it is
built with Jekyll, so `.well-known` is served as-is.

Verify: `https://drelz.github.io/.well-known/assetlinks.json` returns the JSON.

### 5. Generate the Android project and build the APK

If you want Bubblewrap to manage the fingerprints in `twa-manifest.json`, optionally run:

```
npx @bubblewrap/cli fingerprint add <SHA256-FINGERPRINT> --name release
```

Then, from this `twa/` folder:

```
npx @bubblewrap/cli update
npx @bubblewrap/cli build
```

(Or from `source/`: `npm run apk:update`, `npm run apk:build`.)

`update` regenerates the Android project from `twa-manifest.json`. `build` prompts for the
keystore and key passwords (or set `BUBBLEWRAP_KEYSTORE_PASSWORD` and
`BUBBLEWRAP_KEY_PASSWORD`) and writes:

- `app-release-signed.apk` — sideload this to the device.
- `app-release-bundle.aab` — for Google Play, if you publish there.

Note: `twa-manifest.json` currently points `signingKey.path` at `./android.keystore`
relative to the folder Bubblewrap runs in. If you generated the keystore elsewhere, update
that path first.

## Install and verify on the device

1. Enable **Install unknown apps** for your file manager / browser, transfer
   `app-release-signed.apk` to the phone, and install it.
2. Launch **MusicBuddy** from the app drawer. It should open full-screen with **no URL
   bar**. If the URL bar is visible, Chrome rejected Digital Asset Links: re-check the
   hosted file URL, package ID, and fingerprint, then clear the app's storage or reinstall.
3. Allow camera access when prompted and scan a Spotify track/album card.
4. Sign in to Spotify. The approve page opens in a Chrome Custom Tab (with a URL bar) and
   returns to the full-screen app after approval; the refresh token stays in Chrome's
   storage for the site.
5. Confirm playback starts, the screen stays awake while scanning, and playback stops at
   the end of the track/album.

The device needs a TWA-capable Chrome installed and up to date; without it, the app falls
back to a Chrome Custom Tab, which shows browser UI.

## Changing app details later

Edit `twa-manifest.json` (for example bump `appVersion`/`appVersionCode`, or change the
icon after re-running `npm run icons` and redeploying), then run `update` and `build` again,
sign with the same keystore, and reinstall. No asset links change is needed as long as the
package ID and signing key stay the same.
