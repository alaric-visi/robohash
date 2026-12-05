# Roadmap

A phased plan for turning Robohash Explorer from a complete API overview into a tool people use, share and come back to. Each phase ships on its own and leaves the app better than it found it.

**Design rules for every phase.** These come from the GRIDS reference:

1. Black ink on `#efefef` paper, 1px rules, one neo-grotesk. Colour comes only from the characters, and from Crazy mode.
2. Structure is information. Every rule, column and label should mean something; if it's decoration, cut it.
3. Spend motion in one place per screen. Right now that place is the hero monogram.
4. The URL is the product. Any state worth having should be expressible as, or linked to, a robohash URL.

---

## Phase 0: Baseline (done in this commit)

| Area | Delivered |
|---|---|
| Project | Vite 8 + TypeScript 7 (strict, `noUncheckedIndexedAccess`), Vitest, no framework, no CDN dependencies. |
| API layer | Typed catalogue of all 6 sets, 10 colours, 2 background sets and 7 formats. `buildUrl`/`parseUrl` cover both query and path styles, and `explain()` describes server behaviour in plain English. 33 unit tests. |
| Loader | The original Three.js "RH" block loader, rebuilt as **one shared WebGL context** that draws into cheap 2D canvases. The old one-iframe-per-tile design hit the browser's limit of about 16 WebGL contexts. Three.js loads lazily, after first paint. |
| UI | GRIDS-style header with working **Grid** and **Crazy mode** switches, a fitted wordmark hero, Generator (all sets, backgrounds, colours, 12/24/48), a Sets catalogue with layer counts, a Same-text matrix, a URL Builder (every option, live preview, copy/download, paste-to-load) and a Reference of verified quirks. |
| Docs | `docs/API.md` (complete API overview plus verification log), this roadmap, README. |

**Known gaps:** state isn't saved or shareable; images load without a global request queue; there are no browser tests; the typeface is whatever Helvetica the system has.

---

## Phase 1: Solid ground (about 1–2 weeks)

*Goal: make what exists reliable, shareable and accessible before adding more.*

### 1.1 Shareable, persistent state ★ high impact
- Mirror Generator and Builder state into the page URL (`?view=builder&text=…&set=set5`) with `history.replaceState`, so back and forward work.
- Add a **"Copy link to this view"** button next to Copy URL.
- Keep Grid and Crazy preferences and the last Builder state in `localStorage`, wrapped in try/catch.
- *Done when* reloading any view restores it exactly, and a pasted link opens the same view on another machine.

### 1.2 Request scheduler ★ high impact
The page can ask for 90+ images at once from a free service.
- Add an `ImageQueue` with at most 6 requests in flight, priority for tiles in the viewport, and an `AbortController` so regenerating cancels stale requests.
- When the service returns 429, pause the queue globally with exponential backoff and show a quiet status line: "robohash.org is busy, retrying in 4s".
- *Done when* a burst regenerate of 48 tiles never sends more than 6 concurrent requests, and a simulated 429 recovers without user action.

### 1.3 Accessibility pass
- Run an axe audit and fix everything, aiming for zero serious issues.
- Make tile grids keyboard-navigable with arrow keys (roving tabindex). Enter opens a tile.
- After "open in builder", move focus to the preview heading and announce the change.
- Check contrast on the muted text, warn tone and disabled pills; check `prefers-reduced-motion` covers every animation.

### 1.4 Browser tests and CI
- Use Playwright against the **self-hosted Docker image** (`VITE_ROBOHASH_ORIGIN=http://localhost:8080`) so tests are deterministic and never touch the public service.
- Cover these flows: generate, open in builder, change every option, paste a URL, Crazy mode, Grid overlay, and mobile layout.
- Add visual regression screenshots at 390, 768 and 1440 px.
- Set up GitHub Actions: typecheck, unit, build, e2e. Deploy previews on Netlify or GitHub Pages.

### 1.5 Typeface decision
- The reference uses a Helvetica Now / Neue Haas-style grotesk. Choose between **system Helvetica**, which is free but varies on Windows and Linux, and a **self-hosted licensed grotesk** (`@font-face`, `font-display: swap`, subset to Latin), then lock the type scale.

---

## Phase 2: Core UX upgrades (about 2–3 weeks)

*Goal: go from "look at the API" to "get avatars for a real job".*

### 2.1 Inspector drawer ★ high impact
Replace the scroll-jump to the Builder with a right-hand **drawer** that opens over the grid:
- a large preview with the seed, set, background and colour
- **one-tap variants**: the same text across all 6 sets, 3 backgrounds and (for robots) 10 colours, so you can compare without leaving the grid
- Copy URL, Copy image, Download in any format, and Open in Builder
- a deep-linkable URL (`#inspect=…`); Esc closes it and focus returns to the tile.

### 2.2 Batch avatar maker ★ high impact
The most common real use is "give me avatars for this list".
- Paste names or emails, or drop a CSV. Choose a set, background, size and format, and see the grid instantly.
- Export a **ZIP** of images (JSZip; CORS is open), a **CSV** of `name,url`, or a **contact-sheet PNG** composed in a canvas.
- Add a "Gravatar first" toggle for email lists.
- Process the list through the Phase 1 queue, with progress and cancel.

### 2.3 Favourites and compare
- Pin any tile (☆), and keep a pinned tray along the bottom edge.
- **Compare mode**: 2–4 pinned avatars side by side at large size, with their URLs.
- Export pins in the same formats as the batch maker.

### 2.4 Generator refinements
- "Load more" (or infinite scroll with a sentinel) instead of fixed counts.
- A **seed prefix** option (`team-alpha-…`) for themed batches.
- Keyboard shortcuts: `R` regenerate, `G` grid, `C` crazy, `/` focus text, `?` cheat-sheet dialog.
- Show how a tile's options were chosen in Crazy mode, and add a "lock" per option so you can randomise only some.

---

## Phase 3: Visual design and motion (about 2 weeks)

*Goal: make the GRIDS language feel authored rather than applied.*

### 3.1 Editorial grid
- Make the 12-column grid the real layout primitive. Every section snaps to it, and the Grid overlay shows the columns actually in use.
- Add a **section index rail** at desktop widths, in the manner of the reference's "Intro / Grids / Books" breadcrumb, with the current section shown in ink.
- Large set names in the Sets section could get the wordmark treatment, fitted to their column.

### 3.2 Hero as an instrument
- Bring back **drag-to-rotate** on the hero monogram (the original had it). It's the page's single bit of play.
- Let the monogram react to the text being typed in Same text or Builder, for example by flashing blocks per keystroke. Keep it subtle, and turn it off for reduced motion.

### 3.3 Crazy mode v2
- Animate the shuffle with the View Transitions API, so tiles fly to their new positions on regenerate.
- Add rotation, scale and overlap, in the spirit of the reference's Crazy mode, while keeping text legible and hit targets intact.

### 3.4 Ink theme
- Add an inverted palette (paper `#0e0e0e`, ink `#efefef`) through the existing tokens, following `prefers-color-scheme` with a manual override. Tile frames stay neutral so character colours read the same on both.

### 3.5 Print and export styles
- Add a print stylesheet that turns the Generator or a batch into a clean contact sheet: names under tiles and the URL in small type.

---

## Phase 4: Depth and platform (about 2–3 weeks)

*Goal: explain the hash itself, and make the app sturdy at scale.*

### 4.1 Hash anatomy ★ signature feature
Re-implement the Robohash selection algorithm client-side: SHA-512 through WebCrypto, 11 slots, folder ordering. Then show **why** an image looks the way it does:
- the digest split into slots, and which slot chose which layer
- an "exploded" view of the layers. The part PNGs can come from the GitHub repo (CC-BY) through a build-time manifest, or from a self-hosted instance.
- Toggle any layer to a different variant to see what the hash *could* have produced.
- This is also a correctness test: the composed image must match the server's pixel for pixel.

### 4.2 Offline and installable
- Add a service worker that caches every robohash image you've viewed. URLs are immutable, so cache-first is safe.
- Add a web app manifest, so it's installable and the batch maker works offline for seen URLs.

### 4.3 Origin switcher
- Add a UI control to switch between robohash.org and a custom origin (Docker), stored per browser. Show a badge when not on the public service.

### 4.4 Performance budget
- Lighthouse 95+ on mobile; LCP under 2.0 s on 4G.
- The Three.js chunk (about 130 KB gzip) is already lazy. Next options are a hand-rolled WebGL or CSS-3D monogram (about 5 KB), or loading Three only once the hero is visible. Add a CSS-only fallback when WebGL is unavailable or `Save-Data` is on.
- Request sizes match rendered sizes through `srcset`/`sizes`, already in place. Audit with the Network panel.

---

## Prioritisation at a glance

| Item | Impact | Effort | Phase |
|---|---|---|---|
| Shareable state | High | S | 1 |
| Request scheduler | High | M | 1 |
| Accessibility pass | High | M | 1 |
| Browser tests + CI | Medium | M | 1 |
| Inspector drawer | High | M | 2 |
| Batch avatar maker | High | M | 2 |
| Favourites + compare | Medium | S | 2 |
| Editorial grid + index rail | Medium | M | 3 |
| Hero drag + reactions | Low | S | 3 |
| Crazy mode v2 | Low | S | 3 |
| Ink theme | Medium | S | 3 |
| Hash anatomy | High | L | 4 |
| Offline / PWA | Medium | M | 4 |
| Performance budget | Medium | M | 4 |

S = up to 2 days, M = 3–5 days, L = 1–2 weeks.

## Risks

- **The public service is best-effort.** Batch features (2.2) and tests (1.4) must default to throttling, and should point heavy users at the Docker image.
- **`set=any` can change** when sets are added upstream. Pin sets wherever results must stay stable, such as tests, favourites and batch exports.
- **Licensing.** The artwork is CC-BY, so keep the credits footer, and add attribution to exported ZIPs and contact sheets (a `CREDITS.txt`).
