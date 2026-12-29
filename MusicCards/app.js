/**
 * MusicCards
 * Turns Spotify track/album links into printable A4 QR cards for MusicBuddy.
 *
 * - QR encodes the canonical Spotify URL (MusicBuddy-compatible).
 * - Title + cover are auto-fetched via Spotify oEmbed (no auth).
 * - Artist is auto-filled from the Spotify Web API when signed in, and always editable by hand.
 */
(() => {
  'use strict';

  const spotify = window.MusicCardsSpotify;

  // ─── Elements ────────────────────────────────────────────────────────────
  const spotifyAuthBtn = document.getElementById('spotifyAuthBtn');
  const spotifyRedirectNote = document.getElementById('spotifyRedirectNote');
  const spotifyRedirectUri = document.getElementById('spotifyRedirectUri');
  const linksInput = document.getElementById('linksInput');
  const generateBtn = document.getElementById('generateBtn');
  const clearBtn = document.getElementById('clearBtn');
  const printBtn = document.getElementById('printBtn');
  const layoutSelect = document.getElementById('layoutSelect');
  const cutGuides = document.getElementById('cutGuides');
  const showUrl = document.getElementById('showUrl');
  const sheetsEl = document.getElementById('sheets');
  const emptyState = document.getElementById('emptyState');
  const statusArea = document.getElementById('statusArea');
  const inputCount = document.getElementById('inputCount');
  const statCards = document.getElementById('statCards');
  const statSheets = document.getElementById('statSheets');
  const statLayout = document.getElementById('statLayout');

  // ─── State ───────────────────────────────────────────────────────────────
  /** @type {Array<Card>} */
  let cards = [];
  let nextId = 1;

  /**
   * @typedef {Object} Card
   * @property {number} localId
   * @property {'track'|'album'} kind
   * @property {string} spotifyId
   * @property {string} url        - canonical https://open.spotify.com/...
   * @property {string} uri        - spotify:track:...
   * @property {string} title
   * @property {string} artist
   * @property {boolean} artistEdited - true once the user edited the artist by hand
   * @property {string} cover      - image URL
   * @property {'loading'|'ready'|'error'} status
   * @property {string} [error]
   */

  // ─── Parsing (MusicBuddy-compatible) ─────────────────────────────────────
  const SPOTIFY_ID_RE = /^[0-9A-Za-z]{22}$/;
  const INTL_PREFIX_RE = /^intl-[a-z]{2}$/i;

  function parseSpotifyLink(raw) {
    const text = raw.trim();
    if (!text) return { ok: false, reason: 'empty' };

    // URI form: spotify:track:<id> / spotify:album:<id>
    if (/^spotify:/i.test(text)) {
      const parts = text.split(':');
      const kind = (parts[1] || '').toLowerCase();
      const id = parts[2] || '';
      if (parts.length !== 3 || !['track', 'album'].includes(kind)) {
        return { ok: false, reason: 'unsupported', raw: text, kind };
      }
      if (!SPOTIFY_ID_RE.test(id)) return { ok: false, reason: 'invalid', raw: text };
      return { ok: true, kind, id, url: `https://open.spotify.com/${kind}/${id}`, uri: `spotify:${kind}:${id}` };
    }

    // URL form
    let url;
    try {
      url = new URL(text);
    } catch {
      return { ok: false, reason: 'not-spotify', raw: text };
    }
    if (!/^https?:$/i.test(url.protocol)) return { ok: false, reason: 'not-spotify', raw: text };
    if (url.hostname.toLowerCase() !== 'open.spotify.com') {
      return { ok: false, reason: 'not-spotify', raw: text };
    }

    const segments = url.pathname.split('/').filter(Boolean);
    const start = INTL_PREFIX_RE.test(segments[0] || '') ? 1 : 0;
    const kind = (segments[start] || '').toLowerCase();
    const id = segments[start + 1] || '';

    if (!['track', 'album'].includes(kind)) {
      return { ok: false, reason: 'unsupported', raw: text, kind };
    }
    if (!SPOTIFY_ID_RE.test(id)) return { ok: false, reason: 'invalid', raw: text };
    return { ok: true, kind, id, url: `https://open.spotify.com/${kind}/${id}`, uri: `spotify:${kind}:${id}` };
  }

  function describeParseError(result) {
    if (result.reason === 'not-spotify') return `Not a Spotify link: "${truncate(result.raw, 80)}"`;
    if (result.reason === 'invalid') return `Looks like a Spotify ${result.kind || 'link'} but the ID is invalid: "${truncate(result.raw, 80)}"`;
    if (result.reason === 'unsupported') {
      const kind = result.kind && result.kind !== 'undefined' ? result.kind : 'link';
      return `Unsupported Spotify type (${kind}). Only tracks and albums work: "${truncate(result.raw, 80)}"`;
    }
    return `Could not read link: "${truncate(result.raw, 80)}"`;
  }

  function truncate(str, n) {
    if (!str) return '';
    return str.length > n ? str.slice(0, n - 1) + '…' : str;
  }

  // ─── Metadata (oEmbed) ───────────────────────────────────────────────────
  async function fetchOembed(spotifyUrl) {
    const endpoint = 'https://open.spotify.com/oembed?url=' + encodeURIComponent(spotifyUrl);
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    if (!res.ok) {
      throw new Error('Metadata request failed (' + res.status + ')');
    }
    const data = await res.json();
    return {
      title: (data && typeof data.title === 'string' ? data.title : '').trim(),
      cover: (data && typeof data.thumbnail_url === 'string' ? data.thumbnail_url : '').trim(),
    };
  }

  async function loadCardMetadata(card) {
    const artists = !card.artistEdited && spotify.isSignedIn()
      ? spotify.fetchArtists(card.kind, card.spotifyId)
      : Promise.resolve(null);
    const [oembedResult, artistResult] = await Promise.allSettled([fetchOembed(card.url), artists]);

    const patch = {};
    let oembedFailed = false;
    if (oembedResult.status === 'fulfilled') {
      const meta = oembedResult.value;
      if (meta.title) card.title = meta.title;
      else if (card.title.indexOf('Loading') === 0) card.title = card.kind === 'album' ? 'Untitled album' : 'Untitled track';
      if (meta.cover) card.cover = meta.cover;
      patch.title = card.title;
      patch.cover = card.cover;
      card.status = 'ready';
    } else {
      oembedFailed = true;
      card.status = 'error';
      card.error = oembedResult.reason && oembedResult.reason.message ? oembedResult.reason.message : 'Metadata fetch failed';
      if (card.title.indexOf('Loading') === 0) {
        card.title = card.kind === 'album' ? 'Album' : 'Track';
        patch.title = card.title;
      }
      console.warn('oEmbed failed for', card.url, oembedResult.reason);
    }

    if (artistResult.status === 'fulfilled' && typeof artistResult.value === 'string' && artistResult.value) {
      card.artist = artistResult.value;
      patch.artist = card.artist;
    }
    const artistFailed = artistResult.status === 'rejected';
    if (artistFailed) console.warn('Spotify artist lookup failed for', card.url, artistResult.reason);

    if (Object.keys(patch).length > 0) updateCardMeta(card.localId, patch);
    return { oembedFailed, artistFailed };
  }

  // ─── QR ──────────────────────────────────────────────────────────────────
  function makeQrMarkup(url) {
    // qrcode-generator global (vendored). API: qrcode(typeNumber, errorCorrectionLevel)
    // typeNumber 0 = auto. 'M' is a good balance for print.
    if (typeof qrcode !== 'function') {
      return '<div class="qr-fallback" style="font-size:9px;color:#b54a3c;padding:8px;">QR library missing</div>';
    }
    try {
      const qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      // Prefer SVG for crisp printing.
      if (typeof qr.createSvgTag === 'function') {
        try {
          // Newer API: object options
          const svg = qr.createSvgTag({ cellSize: 2, margin: 4, scalable: true });
          return normalizeSvg(svg);
        } catch (_) {
          // Older API: (cellSize, margin)
          const svg = qr.createSvgTag(2, 4);
          return normalizeSvg(svg);
        }
      }
      // Fallback to data URL image
      const imgTag = qr.createImgTag(4, 4);
      return imgTag;
    } catch (err) {
      console.error('QR generation failed', err);
      return '<div class="qr-fallback" style="font-size:9px;color:#b54a3c;padding:8px;">QR error</div>';
    }
  }

  function normalizeSvg(svg) {
    // Ensure the SVG scales to the CSS box (remove fixed px width/height if present, keep viewBox).
    // qrcode-generator with scalable:true usually does this, but be defensive.
    if (!svg) return svg;
    let out = svg;
    // Make sure it has width/height 100% for our container sizing.
    if (out.indexOf('width="100%"') === -1) {
      out = out.replace(/<svg\b([^>]*)>/, (m, attrs) => {
        // remove fixed width/height attributes but keep viewBox
        let a = attrs
          .replace(/\swidth="[^"]*"/, '')
          .replace(/\sheight="[^"]*"/, '');
        return '<svg' + a + ' width="100%" height="100%">';
      });
    }
    // Ensure a11y
    if (out.indexOf('role="img"') === -1) {
      out = out.replace('<svg', '<svg role="img" aria-label="QR code"');
    }
    return out;
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function layoutInfo(value) {
    if (value === '3x5') return { cols: 3, rows: 5, perPage: 15, label: '3 × 5' };
    return { cols: 3, rows: 4, perPage: 12, label: '3 × 4' };
  }

  function currentLayout() {
    return layoutInfo(layoutSelect.value);
  }

  function shortLink(url) {
    try {
      const u = new URL(url);
      return (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
    } catch {
      return url;
    }
  }

  function getInputLines() {
    return linksInput.value
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }

  function updateInputCount() {
    const n = getInputLines().length;
    inputCount.textContent = n ? (n + ' line' + (n === 1 ? '' : 's')) : '';
  }

  // ─── Rendering ───────────────────────────────────────────────────────────
  function render() {
    const layout = currentLayout();
    sheetsEl.dataset.layout = layoutSelect.value;
    sheetsEl.classList.toggle('show-guides', !!cutGuides.checked);
    sheetsEl.classList.toggle('show-url', !!showUrl.checked);
    sheetsEl.innerHTML = '';

    statCards.textContent = String(cards.length);
    statLayout.textContent = layout.label;

    if (cards.length === 0) {
      emptyState.classList.remove('hidden');
      statSheets.textContent = '0';
      printBtn.disabled = true;
      return;
    }

    emptyState.classList.add('hidden');
    printBtn.disabled = false;

    const perPage = layout.perPage;
    const pageCount = Math.ceil(cards.length / perPage);
    statSheets.textContent = String(pageCount);

    for (let p = 0; p < pageCount; p++) {
      const chunk = cards.slice(p * perPage, (p + 1) * perPage);
      sheetsEl.appendChild(buildSheet(chunk, p + 1, pageCount));
    }
  }

  function buildSheet(chunk, pageNum, pageCount) {
    const sheet = document.createElement('section');
    sheet.className = 'sheet';
    sheet.setAttribute('aria-label', 'Sheet ' + pageNum + ' of ' + pageCount);

    const label = document.createElement('div');
    label.className = 'sheet-label no-print';
    label.textContent = 'Sheet ' + pageNum + ' / ' + pageCount;
    sheet.appendChild(label);

    const grid = document.createElement('div');
    grid.className = 'card-grid';

    for (const card of chunk) {
      grid.appendChild(buildCard(card));
    }

    sheet.appendChild(grid);
    return sheet;
  }

  function buildCard(card) {
    const el = document.createElement('article');
    el.className = 'card';
    el.dataset.cardId = String(card.localId);

    // QR
    const qrWrap = document.createElement('div');
    qrWrap.className = 'card-qr';
    qrWrap.innerHTML = makeQrMarkup(card.url);
    el.appendChild(qrWrap);

    // Cover
    if (card.cover) {
      const img = document.createElement('img');
      img.className = 'card-cover';
      img.src = card.cover;
      img.alt = card.title ? ('Cover: ' + card.title) : 'Album cover';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';
      // If the image fails to load, replace with placeholder.
      img.addEventListener('error', () => {
        const ph = buildCoverPlaceholder();
        img.replaceWith(ph);
      }, { once: true });
      el.appendChild(img);
    } else {
      el.appendChild(buildCoverPlaceholder());
    }

    // Meta
    const meta = document.createElement('div');
    meta.className = 'card-meta';

    const titleEl = document.createElement('div');
    titleEl.className = 'card-title';
    titleEl.textContent = card.title || (card.kind === 'album' ? 'Album' : 'Track');
    titleEl.title = card.title || '';
    meta.appendChild(titleEl);

    const artistEl = document.createElement('input');
    artistEl.type = 'text';
    artistEl.className = 'card-artist';
    artistEl.placeholder = spotify.isSignedIn() ? 'Artist (type name)' : 'Artist (sign in or type name)';
    artistEl.value = card.artist || '';
    artistEl.setAttribute('aria-label', 'Artist for ' + (card.title || 'this card'));
    artistEl.autocomplete = 'off';
    artistEl.spellcheck = false;
    const artistPrintEl = document.createElement('div');
    artistPrintEl.className = 'card-artist-print';
    artistPrintEl.textContent = card.artist || '';

    const syncArtist = () => {
      card.artist = artistEl.value.trim();
      card.artistEdited = true;
      artistPrintEl.textContent = card.artist;
    };
    artistEl.addEventListener('input', syncArtist);
    artistEl.addEventListener('change', () => {
      artistEl.value = artistEl.value.trim();
      syncArtist();
    });
    artistEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        artistEl.blur();
      }
    });
    meta.appendChild(artistEl);
    meta.appendChild(artistPrintEl);

    el.appendChild(meta);

    // Short URL (optional)
    const urlEl = document.createElement('div');
    urlEl.className = 'card-url';
    urlEl.textContent = shortLink(card.url);
    urlEl.title = card.url;
    el.appendChild(urlEl);

    // Footer mark
    const foot = document.createElement('div');
    foot.className = 'card-footer-mark';
    foot.textContent = 'MusicBuddy';
    el.appendChild(foot);

    return el;
  }

  function buildCoverPlaceholder() {
    const ph = document.createElement('div');
    ph.className = 'card-cover placeholder';
    ph.setAttribute('aria-hidden', 'true');
    ph.textContent = '♪';
    return ph;
  }

  function updateCardMeta(localId, patch) {
    const card = cards.find((c) => c.localId === localId);
    if (!card) return;
    Object.assign(card, patch);

    // Targeted DOM update (no full re-render, preserves artist focus/edits elsewhere).
    const el = sheetsEl.querySelector('.card[data-card-id="' + localId + '"]');
    if (!el) {
      // Card might be on a different page now? just rerender.
      render();
      return;
    }

    if (patch.title !== undefined) {
      const titleEl = el.querySelector('.card-title');
      if (titleEl) {
        titleEl.textContent = card.title || (card.kind === 'album' ? 'Album' : 'Track');
        titleEl.title = card.title || '';
      }
      const artistEl = el.querySelector('.card-artist');
      if (artistEl) artistEl.setAttribute('aria-label', 'Artist for ' + (card.title || 'this card'));
      const artistPrintEl = el.querySelector('.card-artist-print');
      if (artistPrintEl) artistPrintEl.textContent = card.artist || '';
      // Update placeholder cover alt if still placeholder? not critical.
    }

    if (patch.artist !== undefined) {
      const artistEl = el.querySelector('.card-artist');
      if (artistEl && document.activeElement !== artistEl) artistEl.value = card.artist || '';
      const artistPrintEl = el.querySelector('.card-artist-print');
      if (artistPrintEl) artistPrintEl.textContent = card.artist || '';
    }

    if (patch.cover !== undefined) {
      const old = el.querySelector('.card-cover');
      if (old) {
        if (card.cover) {
          const img = document.createElement('img');
          img.className = 'card-cover';
          img.src = card.cover;
          img.alt = card.title ? ('Cover: ' + card.title) : 'Album cover';
          img.loading = 'lazy';
          img.referrerPolicy = 'no-referrer';
          img.decoding = 'async';
          img.addEventListener('error', () => {
            img.replaceWith(buildCoverPlaceholder());
          }, { once: true });
          old.replaceWith(img);
        } else {
          old.replaceWith(buildCoverPlaceholder());
        }
      }
    }
  }

  // ─── Status ──────────────────────────────────────────────────────────────
  function setStatus(html, kind) {
    statusArea.className = 'status-area' + (kind ? ' status-' + kind : '');
    statusArea.innerHTML = html;
  }

  function clearStatus() {
    statusArea.className = 'status-area';
    statusArea.innerHTML = '';
  }

  // ─── Generate ────────────────────────────────────────────────────────────
  function generate() {
    const lines = getInputLines();
    clearStatus();

    if (lines.length === 0) {
      cards = [];
      render();
      setStatus('<span class="status-error">Paste at least one Spotify link first.</span>');
      return;
    }

    const errors = [];
    const nextCards = [];
    const seen = new Set();
    let dupes = 0;

    // Preserve artist edits from previous generation (keyed by canonical URL).
    const previousArtistByUrl = new Map();
    for (const c of cards) {
      if (c.artistEdited) previousArtistByUrl.set(c.url, { artist: c.artist, edited: true });
      else if (c.artist && !previousArtistByUrl.has(c.url)) previousArtistByUrl.set(c.url, { artist: c.artist, edited: false });
    }

    lines.forEach((line, index) => {
      const parsed = parseSpotifyLink(line);
      if (!parsed.ok) {
        if (parsed.reason !== 'empty') errors.push('Line ' + (index + 1) + ': ' + describeParseError(parsed));
        return;
      }
      if (seen.has(parsed.url)) {
        dupes++;
        return;
      }
      seen.add(parsed.url);

      nextCards.push({
        localId: nextId++,
        kind: parsed.kind,
        spotifyId: parsed.id,
        url: parsed.url,
        uri: parsed.uri,
        title: parsed.kind === 'album' ? 'Loading album…' : 'Loading track…',
        artist: (previousArtistByUrl.get(parsed.url) || {}).artist || '',
        artistEdited: !!(previousArtistByUrl.get(parsed.url) || {}).edited,
        cover: '',
        status: 'loading',
      });
    });

    cards = nextCards;
    render();

    if (cards.length === 0 && errors.length > 0) {
      setStatus(
        '<span class="status-error">No valid Spotify track/album links found.</span>' +
        '<ul class="status-list">' + errors.map((e) => '<li>' + escapeHtml(e) + '</li>').join('') + '</ul>'
      );
      return;
    }

    // Kick off metadata fetches.
    let pending = cards.length;
    let failed = 0;
    let artistFailures = 0;

    const updateSummary = () => {
      const parts = [];
      parts.push('<span class="status-ok">' + cards.length + ' card' + (cards.length === 1 ? '' : 's') + ' ready to print.</span>');
      if (pending > 0) parts.push(' Fetching metadata… (' + pending + ' left)');
      if (failed > 0) parts.push(' <span class="status-error">' + failed + ' metadata fetch' + (failed === 1 ? '' : 'es') + ' failed (you can still print/edit them).</span>');
      if (artistFailures > 0) parts.push(' <span class="status-error">' + artistFailures + ' artist lookup' + (artistFailures === 1 ? '' : 's') + ' failed (type them by hand or sign in again).</span>');
      if (!spotify.isSignedIn() && pending === 0) parts.push(' <a href="#" id="signInHint">Sign in with Spotify</a> to fill artist names automatically.');
      if (dupes > 0) parts.push(' Skipped ' + dupes + ' duplicate' + (dupes === 1 ? '' : 's') + '.');
      if (errors.length > 0) {
        parts.push('<ul class="status-list">' + errors.map((e) => '<li>' + escapeHtml(e) + '</li>').join('') + '</ul>');
      }
      setStatus(parts.join(''));
      const signInHint = document.getElementById('signInHint');
      if (signInHint) signInHint.addEventListener('click', (e) => { e.preventDefault(); void spotify.beginLogin(); });
    };

    updateSummary();

    for (const card of cards) {
      loadCardMetadata(card)
        .then(({ oembedFailed, artistFailed }) => {
          if (oembedFailed) failed++;
          if (artistFailed) artistFailures++;
        })
        .finally(() => {
          pending--;
          updateSummary();
        });
    }
  }

  // ─── Spotify sign-in ─────────────────────────────────────────────────────
  function syncAuthButton() {
    const signedIn = spotify.isSignedIn();
    spotifyAuthBtn.textContent = signedIn ? 'Spotify connected ✓' : 'Sign in with Spotify';
    spotifyAuthBtn.title = signedIn
      ? 'Artist names are auto-filled. Click to sign out.'
      : 'Sign in to auto-fill artist names from Spotify.';
    spotifyAuthBtn.setAttribute('aria-pressed', String(signedIn));
    spotifyRedirectUri.textContent = spotify.getRedirectUri();
    spotifyRedirectNote.hidden = signedIn;
  }

  function fillExistingArtists() {
    const targets = cards.filter((c) => !c.artistEdited && !c.artist);
    for (const card of targets) {
      spotify.fetchArtists(card.kind, card.spotifyId)
        .then((artists) => {
          if (artists) {
            card.artist = artists;
            updateCardMeta(card.localId, { artist: artists });
          }
        })
        .catch((err) => console.warn('Spotify artist lookup failed for', card.url, err));
    }
  }

  spotifyAuthBtn.addEventListener('click', () => {
    if (spotify.isSignedIn()) {
      spotify.signOut();
      syncAuthButton();
      render();
      if (cards.length > 0) setStatus('<span class="status-ok">Signed out. Artist names can be edited by hand.</span>');
      return;
    }
    void spotify.beginLogin();
  });

  // ─── Events ──────────────────────────────────────────────────────────────
  generateBtn.addEventListener('click', generate);

  clearBtn.addEventListener('click', () => {
    linksInput.value = '';
    cards = [];
    clearStatus();
    updateInputCount();
    render();
    linksInput.focus();
  });

  printBtn.addEventListener('click', () => {
    if (cards.length === 0) return;
    window.print();
  });

  layoutSelect.addEventListener('change', () => {
    render();
  });

  cutGuides.addEventListener('change', () => {
    sheetsEl.classList.toggle('show-guides', !!cutGuides.checked);
  });

  showUrl.addEventListener('change', () => {
    sheetsEl.classList.toggle('show-url', !!showUrl.checked);
  });

  linksInput.addEventListener('input', updateInputCount);

  // Ctrl/Cmd+Enter to generate
  linksInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      generate();
    }
  });


  // Initial render and OAuth callback handling
  render();
  syncAuthButton();
  void spotify.handleCallback().then((result) => {
    syncAuthButton();
    render();
    if (result.kind === 'error') setStatus('<span class="status-error">' + escapeHtml(result.message) + '</span>');
    if (result.kind === 'success' && cards.length > 0) fillExistingArtists();
  });
})();

