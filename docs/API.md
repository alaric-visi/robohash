# The Robohash API: a complete overview

Robohash turns any string into a deterministic avatar. There's no key and no JSON: every request is a URL that returns an image.

This reference combines three sources:

- the official README and homepage at robohash.org
- the server source (`robohash/webfront.py`, `robohash/robohash.py` and the asset folders in [e1ven/Robohash](https://github.com/e1ven/Robohash), commit `52cb152`, March 2026)
- live requests made against robohash.org on 5 December 2026. The results are in the [verification log](#verification-log).

Where the README and the server disagree, this document follows the server.

---

## 1. URL anatomy

```
https://robohash.org/{text}{.ext}?{options}
https://robohash.org/{text}{.ext}/{key}_{value}/{key}_{value}   ← path style
```

| Part | Example | Notes |
|---|---|---|
| `{text}` | `hello`, `me@example.com`, `192.168.0.1` | Required. Without it you get the homepage. Case-sensitive. URL-encode it, though `@` is safe as-is. |
| `{.ext}` | `.png`, `.webp` | Optional. Chooses the output format (see [Formats](#5-formats)). Stripped before hashing by default. |
| `{options}` | `?set=set2&bgset=bg1&size=200x200` | All optional. Unknown keys are ignored. |

### Hashing

1. The extension is removed, unless `ignoreext=false` is set.
2. The text is UTF-8 encoded and hashed with **SHA-512**.
3. The 128-character hex digest is split into **11 slots** of 11 hex characters, and each slot is read as an integer. The list is then doubled to 22 slots, so sets with many layers don't run out.
4. The slots are used in this order:
   - **slot 0:** robot colour (set1)
   - **slot 1:** which set, for `any` and `sets=`
   - **slot 2:** which background set, for `bgset=any`
   - **slot 3:** which background image
   - **slots 4 and up:** one slot per layer, taken in folder order

The parts are pasted onto a 1024×1024 canvas, composited over the background (if any), then resized to the requested size with Lanczos resampling.

Two things follow from this:

- **Same text and same options give the same image, forever.** The one exception is `set=any`, described next.
- Changing the background keeps every other layer, so you get the same character in front of a new scene. The "Same text" section of the app shows this.
- Changing a robot's colour does **not** keep the robot. The same slots are used, but each colour folder sorts its part files differently, so the same index lands on different parts.

---

## 2. Options

| Option | Values | Default | Behaviour |
|---|---|---|---|
| `set` | `set1` … `set6`, `any` | `set1` | Character set. Unknown values (e.g. `set7`) silently fall back to `set1`. |
| `sets` | comma list of full names, e.g. `set2,set4` | none | The hash picks one of the listed sets (slot 1). Overrides `set`. **Query string only**, because it isn't recognised as a path segment. |
| `color` | `blue` `brown` `green` `grey` `orange` `pink` `purple` `red` `white` `yellow` | from hash | Robots only. **Setting a valid colour forces set1**, even if `set=` names another set. |
| `bgset` | `bg1`, `bg2`, `any` | none | Composites the character over a background scene picked by the hash. |
| `size` | `WIDTHxHEIGHT` | `300x300` | Each side 1–4096 px. A side over 4096 (or negative) silently resets to 300. Non-square sizes stretch the image; nothing is cropped or padded. Parts are 1024px, so sizes above that are upscaled. |
| `ignoreext` | `true`, `false` | `true` | `false` keeps the extension in the hashed text. It **also disables format switching**: `hello.jpg?ignoreext=false` returns a PNG. |
| `gravatar` | `yes`, `hashed` | off | `yes`: the text is an email; the server MD5s it and asks Gravatar. `hashed`: the text is already an MD5. If a Gravatar exists you get a 302 redirect to it, and otherwise the normal Robohash. |

### Path-style options

Every option except `sets` can be written as a path segment, `key_value`:

```
https://robohash.org/hello.png/set_set6/bgset_bg2/size_64x64
```

**Put the segments after the text.** The server removes `/{segment}` from the string, but the first segment has no leading slash, so it stays in the hashed text. These three URLs were checked against the live service:

| URL | Result |
|---|---|
| `/probe.png?set=set6&bgset=bg2&size=64x64` | image A |
| `/probe.png/set_set6/bgset_bg2/size_64x64` | image A (identical bytes) |
| `/set_set6/bgset_bg2/size_64x64/probe.png` | **image B**: hashes `set_set6/probe` |

The homepage example `/set_set3/bgset_bg1/3.14159` therefore doesn't match `?set=set3&bgset=bg1` for the same text. A slash inside your own text can also be misread as an option, so avoid slashes or replace them.

---

## 3. Character sets

| Set | Name | Artist | Layers (variants) | Combinations | In `any` |
|---|---|---|---|---|---|
| `set1` | Robots | Zikri Kader | colour 10 · body 10 · face 10 · accessory 10 · eyes 10 · mouth 10 | 1,000,000 | ✓ |
| `set2` | Monsters | Hrvoje Novakovic | face colour 10 · body colour 10 · face 16 · body 10 · eyes 10 · mouth 10 · nose 10 | 16,000,000 | ✓ |
| `set3` | Robot heads | Julian Peter Arias | base face 90 · wave 1 · antenna 10 · eyes 12 · eyebrows 12 · nose 11 · mouth 9 | 12,830,400 | ✓ |
| `set4` | Kittens | David Revoy | body 15 · fur 10 · eyes 15 · mouth 10 · accessory 16 | 360,000 | ✓ |
| `set5` | Humans (Avataaars) | Pablo Stanley | skin 7 · clothes 243 · eyes 12 · eyebrows 12 · mouth 12 · facial hair 56 · hair/hats 365 · accessories 19 | ≈1.14 trillion | ✗ |
| `set6` | Gorillas | OceanSlim | backdrop 6 · fur 33 · eyes 35 · bloodshot 11 · mouth 26 · eyewear 26 · hat 56 · face tattoo 21 · left tattoo 12 · right tattoo 14 · earring 15 | ≈153 trillion | ✗ |

Notes:

- **set6 isn't in the README.** It's mentioned once on the homepage, as a "member of the guerilla resistance", and it works.
- **Gorillas bring their own opaque backdrop**, so `bgset` is hidden behind it.
- **`set=any` excludes the last two sets.** The server computes the pool as `sets[slot1 % (len(sets) - 2)]`. With six sets that pool is set1–set4. When set6 was added, kittens moved into the pool and some existing `any` hashes changed. If you need images that never change, pin a set or use `sets=` with explicit names.
- **`sets=` needs full names.** The homepage's `?sets=1,3` matches nothing and silently returns set1.
- set1 has ten colour folders with ten drawings per layer each. Their files are numbered in a different order, so `color=red` and `color=blue` give different robots for the same text.

## 4. Backgrounds

| `bgset` | Scenes | Picked by |
|---|---|---|
| `bg1` | 13 | slot 3 |
| `bg2` | 7 | slot 3 |
| `any` | either set | slot 2 picks the set, slot 3 the scene |

## 5. Formats

Set by the extension. Sizes are from the live service for `probe` at 300×300.

| Ext | Content-Type | Size | Displays in `<img>` | Transparency | Documented |
|---|---|---|---|---|---|
| `.png` (default) | `image/png` | 37.0 KB | ✓ | ✓ | ✓ |
| `.jpg` / `.jpeg` | `image/jpeg` | 8.5 KB | ✓ | ✗ (flattened) | ✓ |
| `.gif` | `image/gif` | 10.6 KB | ✓ | ✓ | ✗ |
| `.bmp` | `image/bmp` | 270 KB | ✓ | ✗ (flattened) | ✓ |
| `.webp` | `image/webp` | 11.1 KB | ✓ | ✓ | ✗ |
| `.ppm` | `image/ppm` | 270 KB | ✗ | ✗ | ✗ |
| `.datauri` | `image/datauri` | 49 KB of text | n/a | ✓ (PNG inside) | ✗ |

`.datauri` returns a text body, `data:image/png;base64,…`, which can be inlined in HTML, CSS or JSON. Despite the content type, it isn't an image.

---

## 6. Service behaviour

| Topic | Detail |
|---|---|
| Auth | None. |
| CDN | Cloudflare (`server: cloudflare`, `cf-cache-status`). The first request for a URL is generated; repeats come from cache. |
| Caching | `Cache-Control: max-age=315360000` (10 years). URLs are immutable, so let browsers cache freely. |
| CORS | `Access-Control-Allow-Origin: *`. `fetch()`, `<canvas>` export and the Clipboard API all work cross-origin. (Third-party API directories that say "no CORS" are out of date.) |
| Errors | Bad options never error: they fall back to defaults. Rate limiting returns 429, and the README asks clients to **back off exponentially**. |
| Volume | It's a free, best-effort service. For production or heavy batch work, self-host. |
| Self-hosting | `docker run -p 8080:8080 ghcr.io/e1ven/robohash`. This app follows `VITE_ROBOHASH_ORIGIN`. A Python library is also available (`pip install robohash`), but PyPI 2.0 predates set6. |
| Licence | Artwork is CC-BY. Credit Robohash, for example: "Robots lovingly delivered by Robohash.org". |

---

## 7. Recipes

```html
<!-- Basic -->
<img src="https://robohash.org/jane@example.com?set=set4&size=96x96" width="96" height="96" alt="">

<!-- Retina -->
<img src="https://robohash.org/jane?size=96x96"
     srcset="https://robohash.org/jane?size=96x96 1x, https://robohash.org/jane?size=192x192 2x"
     width="96" height="96" alt="">

<!-- Gravatar first, Robohash fallback -->
<img src="https://robohash.org/jane@example.com?gravatar=yes&set=set5" alt="">
```

```ts
// Download as a file (CORS is open)
const blob = await (await fetch('https://robohash.org/jane.webp?set=set2')).blob();
```

```css
/* Inline via data URI, fetched once at build time */
.avatar { background-image: url("data:image/png;base64,…"); }
```

In this codebase, `buildUrl()` and `parseUrl()` in `src/api/url.ts` cover every option above, and `explain()` describes the server's behaviour for a given request in plain English.

---

## Verification log

These requests were made with `fetch()` from robohash.org on 5 December 2026. Sizes are bytes; dimensions come from decoding the image.

```
probe.png                          200 image/png      37017  300x300
probe.jpg / probe.jpeg             200 image/jpeg      8482  300x300
probe.gif                          200 image/gif      10597  300x300
probe.bmp                          200 image/bmp     270054  300x300
probe.webp                         200 image/webp     11148  300x300
probe.ppm                          200 image/ppm     270015  (not decodable by browsers)
probe.datauri                      200 image/datauri  49378  text "data:image/png;base64,iVBOR…"
probe?set=set6                     200 image/png     152632  300x300
probe?size=5000x5000               200 image/png      37017  300x300   ← reset to default
probe?size=10x10                   200 image/png        397  10x10
probe?set=set7                     identical to probe.png       ← unknown set → set1
probe?sets=1,3                     identical to probe.png       ← short names ignored
probe?sets=set2,set4               identical to ?set=set2       ← hash chose set2
probe?color=red&set=set3           identical to ?color=red      ← colour overrides set
probe?set=any                      identical to ?set=set3       ← hash chose set3
probe.png/set_set6/bgset_bg2/...   identical to query form
set_set6/bgset_bg2/.../probe.png   different image              ← leading segment hashed
```
