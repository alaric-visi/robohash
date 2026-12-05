# Robohash Explorer

A typed, zero-framework web explorer and interactive URL builder for the [Robohash](https://robohash.org) deterministic avatar API. It covers all six character sets (including undocumented `set6` gorillas), every query and path option, all seven output formats, and server-side edge cases verified against the live service and upstream Python source.

Styled after an editorial Swiss-grid layout — black ink on paper, `1px` rules, pill toggles, a toggleable 12-column grid overlay (`g` key), and a shared-context 3D WebGL monogram loader.

![Robohash Explorer Hero](docs/screenshots/hero.png)

---

## Screenshots

### Generator
Random human-readable seeds (`adjective-noun-NNN`) rendered across configurable sets, backgrounds, robot colours, and grid sizes (12, 24, or 48 tiles). Clicking any tile opens its exact configuration in the URL Builder.

![Generator section](docs/screenshots/generator.png)

### Character Sets
Interactive catalogue of all six sets (`set1`–`set6`) with artist attribution, layer breakdowns, exact combination counts, and `set=any` / `color=` / `bgset=` compatibility badges.

![Sets section](docs/screenshots/sets.png)

### Same Text Comparison
Demonstrates SHA-512 hash determinism: one input string rendered across every character set × background combination (plus all ten `set1` robot colours), showing how backgrounds preserve the character while robot colour folders reorder parts.

![Same text comparison](docs/screenshots/same-text.png)

### Interactive URL Builder
Full control over every API parameter — `set`, `sets=`, `color`, `bgset`, `size`, output format, `ignoreext`, `gravatar`, and query vs. path parameter syntax — with a live preview, plain-English server-behaviour notes, one-click copy (URL, HTML, Markdown, image), download, and paste-a-URL-to-load parsing.

![URL Builder](docs/screenshots/builder.png)

### API Reference & Undocumented Behaviour
Concise parameter reference paired with verified edge cases that diverge from the official Robohash README (see also [`docs/API.md`](docs/API.md)).

![Reference section](docs/screenshots/reference.png)

---

## Technical Architecture

### Zero-Framework DOM & State
Rather than shipping a frontend framework, the application is built with strict TypeScript (`ES2022`), a tiny hyperscript DOM helper (`src/ui/dom.ts`), and a ~30-line observable store (`src/state.ts`) driving global UI modes (`grid` overlay and `crazy` mode). Styling uses plain CSS with design tokens (`src/styles/tokens.css`, `base.css`, `components.css`, `sections.css`) and no runtime CSS framework.

### Shared-Context 3D WebGL Block Loader
The original prototype created an `<iframe srcdoc>` with its own Three.js `WebGLRenderer` for every loading tile. Because browsers cap active WebGL contexts at ~16, grids of 24–48 tiles silently lost contexts.

`src/loader/` solves this with a single shared renderer architecture:
- **Lazy Three.js chunk (`src/loader/index.ts`):** Three.js (`~530 kB` minified) is split into its own Vite manual chunk and dynamically imported on first loader registration, keeping it off the critical first-paint path.
- **Single offscreen WebGL context (`src/loader/blockLoader.ts`):** One `BlockLoader` singleton renders the 9×7 voxel `"RH"` monogram (`src/loader/shape.ts`, pure data tested without WebGL) into an offscreen `WebGLRenderer` once per animation frame, then blits the frame into each visible tile's lightweight 2D `<canvas>` via `ctx.drawImage(...)`.
- **Viewport culling & auto-idle:** An `IntersectionObserver` (`rootMargin: '100px'`) tracks visible canvases. When no loading canvases are in view, the `requestAnimationFrame` loop stops completely.
- **Modern Three.js r187 pipeline:** Configured with `SRGBColorSpace`, `ACESFilmicToneMapping`, physical light intensities, and `prefers-reduced-motion` timing adjustments.

### Typed API Engine & Behaviour Explainer
`src/api/catalog.ts` and `src/api/url.ts` model the entire Robohash API surface with strict TypeScript unions and guards:
- **`buildUrl(req)`**: Serialises a `RobohashRequest` to either query style (`?set=set2&bgset=bg1`) or path style (`/set_set2/bgset_bg1`). In path style, options are always emitted *after* the text (leading path options are kept in the hashed string by the server) and query-only parameters like `sets=` automatically stay in the query string.
- **`parseUrl(input)`**: Round-trips any Robohash URL (query, path, or mixed) back into a typed `RobohashRequest` for the Builder's paste-to-load feature.
- **`hasLeadingPathOptions(input)`**: Detects path-style URLs that place options before the text (e.g. `/set_set3/hello`), flagging the subtle hash mismatch.
- **`explain(req)`**: Produces contextual `info` and `warn` notices describing what the server will actually do (e.g. `color=` forcing `set1`, `set=any` excluding `set5`/`set6`, `ignoreext=false` disabling format switching and returning PNG, `set6` opaque backdrops covering `bgset`, non-square stretching, and `>1024px` upscaling).

### Resilient Image Tiles & Deterministic PRNG
- **Responsive `srcset` & backoff (`src/ui/tile.ts`):** Each tile requests `150w`, `300w`, and `600w` candidates via `srcset` with `loading="lazy"` and `decoding="async"`. Failed loads retry automatically with backoff (`1200ms`, then `4000ms`) using a server-ignored cache-busting query param (`retry=N`) before offering a manual **Try again** button.
- **Seedable PRNG (`src/api/seeds.ts`):** Uses `mulberry32` for deterministic shuffles and tests, generating readable `adjective-noun-NNN` seeds.

### Accessibility
- Pill switches and segmented controls are backed by native `<input type="radio">` and `<input type="checkbox">` elements.
- Includes a skip-to-content link, visible keyboard focus rings, descriptive `alt` text and ARIA labels on interactive tiles, `g` shortcut for the 12-column layout grid, and `prefers-reduced-motion` support.

---

## Project Structure

```text
├── docs/
│   ├── API.md                # Full API reference & live verification log
│   └── screenshots/          # Application screenshots used in this README
├── legacy/
│   └── original.html         # Original single-file prototype for reference
├── public/
│   └── favicon.svg
├── src/
│   ├── api/
│   │   ├── catalog.ts        # Typed sets, colours, backgrounds, formats, combination math
│   │   ├── seeds.ts          # Human-readable seed generator + mulberry32 PRNG
│   │   ├── transfer.ts       # Fetch, download, and clipboard helpers
│   │   └── url.ts            # buildUrl(), parseUrl(), explain(), normaliseSize()
│   ├── loader/
│   │   ├── index.ts          # Lazy entry point: registerLoader(), setLoaderPalette()
│   │   ├── blockLoader.ts    # Shared offscreen Three.js renderer → 2D canvas blitter
│   │   ├── shape.ts          # 9×7 "RH" monogram geometry & easing curves (pure)
│   │   └── palettes.ts       # Monochrome & Crazy-mode material/lighting palettes
│   ├── sections/             # header, hero, generator, sets, sameText, builder, reference
│   ├── styles/               # tokens.css, base.css, components.css, sections.css
│   ├── ui/                   # dom, controls, tile, fitText, format, section, toast
│   ├── state.ts              # Observable store (grid, crazy)
│   └── main.ts               # App mount & global keyboard/state bindings
├── tests/
│   ├── catalog.test.ts       # Catalog integrity & combination count tests
│   └── url.test.ts           # URL builder, parser, path-option & explainer tests
├── ROADMAP.md                # Phased UX and design roadmap
├── tsconfig.json             # Strict TypeScript config (noUncheckedIndexedAccess, etc.)
└── vite.config.ts            # Vite 8 + Vitest config with manual Three.js chunking
```

---

## Getting Started

### Prerequisites
- **Node.js** `20.19+` or `22.12+` (see [`.nvmrc`](.nvmrc))
- **npm** `10+`

### Install & Run

```bash
npm ci
npm run dev        # Starts Vite dev server at http://localhost:5173
```

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Typecheck (`tsc --noEmit`) and produce production bundle in `dist/` |
| `npm run preview` | Serve the production `dist/` build locally at `http://localhost:4173` |
| `npm run typecheck` | Run strict TypeScript checking without emitting files |
| `npm test` | Run the Vitest unit test suite once |
| `npm run test:watch` | Run Vitest in interactive watch mode |

### Self-Hosted Robohash Instance
By default, requests target `https://robohash.org`. To point the explorer at a local or private Robohash server, set `VITE_ROBOHASH_ORIGIN` (see [`.env.example`](.env.example)):

```bash
docker run -p 8080:8080 ghcr.io/e1ven/robohash
echo "VITE_ROBOHASH_ORIGIN=http://localhost:8080" > .env.local
npm run dev
```

---

## Build & Testing

- **TypeScript:** Configured with `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `verbatimModuleSyntax: true`, and `isolatedModules: true`.
- **Bundling (`vite.config.ts`):** Targets `es2022` with source maps enabled and isolates `node_modules/three` into a dedicated `three` chunk so application updates do not bust the Three.js cache.
- **Unit Tests (`tests/`):** Vitest (`environment: 'node'`) verifies URL round-tripping, query vs. path ordering, leading-option detection, size clamping, `explain()` warnings, and character set combination math (33 tests).

---

## Credits

Robots lovingly delivered by [Robohash.org](https://robohash.org). Character set artwork is CC-BY:

- **Robots (`set1`):** Zikri Kader
- **Monsters (`set2`):** Hrvoje Novakovic
- **Robot heads (`set3`):** Julian Peter Arias
- **Kittens (`set4`):** David Revoy ([Cat Avatar Generator](https://framagit.org/Deevad/cat-avatar-generator))
- **Humans (`set5`):** Pablo Stanley ([Avataaars](https://avataaars.com/))
- **Gorillas (`set6`):** OceanSlim ([GitHub](https://github.com/0ceanSlim))
