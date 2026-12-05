/**
 * Everything the public Robohash service offers, as typed data.
 *
 * Counts come from the asset folders in github.com/e1ven/Robohash (robohash/sets,
 * robohash/backgrounds); behaviour notes were checked against robohash.org in
 * December 2026. See docs/API.md for the long-form reference.
 */

export const PUBLIC_ORIGIN = 'https://robohash.org';

/** Set VITE_ROBOHASH_ORIGIN (e.g. http://localhost:8080) to use a self-hosted instance. */
export const ROBOHASH_ORIGIN: string =
  (import.meta.env?.VITE_ROBOHASH_ORIGIN as string | undefined)?.replace(/\/+$/, '') || PUBLIC_ORIGIN;

export const SET_IDS = ['set1', 'set2', 'set3', 'set4', 'set5', 'set6'] as const;
export type SetId = (typeof SET_IDS)[number];

/** set1 is the only set drawn in several colours. */
export const COLORS = [
  'blue',
  'brown',
  'green',
  'grey',
  'orange',
  'pink',
  'purple',
  'red',
  'white',
  'yellow',
] as const;
export type Color = (typeof COLORS)[number];

export const BACKGROUNDS = ['bg1', 'bg2'] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** File extensions the service understands. The extension picks the output format. */
export const FORMATS = ['png', 'jpg', 'gif', 'bmp', 'webp', 'ppm', 'datauri'] as const;
export type Format = (typeof FORMATS)[number];

export const MAX_SIZE = 4096;
export const DEFAULT_SIZE = 300;

export interface Layer {
  /** Human name of the part, e.g. "Eyes". */
  readonly name: string;
  /** How many drawings exist for this part. */
  readonly variants: number;
}

export interface CharacterSet {
  readonly id: SetId;
  /** Plural display name, e.g. "Robots". */
  readonly name: string;
  /** Singular noun used in captions and alt text. */
  readonly noun: string;
  readonly artist: string;
  readonly artistUrl?: string;
  readonly blurb: string;
  readonly layers: readonly Layer[];
  /** Whether `set=any` can pick this set. Humans and gorillas are excluded server-side. */
  readonly inAny: boolean;
  /** Whether `color=` applies. Only set1. */
  readonly colorable: boolean;
  /** Set brings its own backdrop, so `bgset` is mostly hidden behind it. */
  readonly ownBackdrop: boolean;
}

export const CHARACTER_SETS: readonly CharacterSet[] = [
  {
    id: 'set1',
    name: 'Robots',
    noun: 'robot',
    artist: 'Zikri Kader',
    blurb: 'The original full-body robots, drawn in ten colours. Also the default when no set is given.',
    layers: [
      { name: 'Colour', variants: COLORS.length },
      { name: 'Body', variants: 10 },
      { name: 'Face', variants: 10 },
      { name: 'Accessory', variants: 10 },
      { name: 'Eyes', variants: 10 },
      { name: 'Mouth', variants: 10 },
    ],
    inAny: true,
    colorable: true,
    ownBackdrop: false,
  },
  {
    id: 'set2',
    name: 'Monsters',
    noun: 'monster',
    artist: 'Hrvoje Novakovic',
    blurb: 'Round, toothy monsters with separate face and body colours.',
    layers: [
      { name: 'Face colour', variants: 10 },
      { name: 'Body colour', variants: 10 },
      { name: 'Face', variants: 16 },
      { name: 'Body', variants: 10 },
      { name: 'Eyes', variants: 10 },
      { name: 'Mouth', variants: 10 },
      { name: 'Nose', variants: 10 },
    ],
    inAny: true,
    colorable: false,
    ownBackdrop: false,
  },
  {
    id: 'set3',
    name: 'Robot heads',
    noun: 'robot head',
    artist: 'Julian Peter Arias',
    blurb: 'Disembodied robot heads. Ninety base faces make this the most varied of the robot sets.',
    layers: [
      { name: 'Base face', variants: 90 },
      { name: 'Wave', variants: 1 },
      { name: 'Antenna', variants: 10 },
      { name: 'Eyes', variants: 12 },
      { name: 'Eyebrows', variants: 12 },
      { name: 'Nose', variants: 11 },
      { name: 'Mouth', variants: 9 },
    ],
    inAny: true,
    colorable: false,
    ownBackdrop: false,
  },
  {
    id: 'set4',
    name: 'Kittens',
    noun: 'kitten',
    artist: 'David Revoy',
    artistUrl: 'https://framagit.org/Deevad/cat-avatar-generator',
    blurb: 'Painted cats from the Cat Avatar Generator.',
    layers: [
      { name: 'Body', variants: 15 },
      { name: 'Fur', variants: 10 },
      { name: 'Eyes', variants: 15 },
      { name: 'Mouth', variants: 10 },
      { name: 'Accessory', variants: 16 },
    ],
    inAny: true,
    colorable: false,
    ownBackdrop: false,
  },
  {
    id: 'set5',
    name: 'Humans',
    noun: 'human',
    artist: 'Pablo Stanley (Avataaars)',
    artistUrl: 'https://avataaars.com/',
    blurb: 'Flat-style people. Hundreds of hairstyles and outfits give this set by far the most combinations.',
    layers: [
      { name: 'Skin', variants: 7 },
      { name: 'Clothes', variants: 243 },
      { name: 'Eyes', variants: 12 },
      { name: 'Eyebrows', variants: 12 },
      { name: 'Mouth', variants: 12 },
      { name: 'Facial hair', variants: 56 },
      { name: 'Hair and hats', variants: 365 },
      { name: 'Accessories', variants: 19 },
    ],
    inAny: false,
    colorable: false,
    ownBackdrop: false,
  },
  {
    id: 'set6',
    name: 'Gorillas',
    noun: 'gorilla',
    artist: 'OceanSlim',
    artistUrl: 'https://github.com/0ceanSlim',
    blurb: 'Pixel-art gorillas with tattoos, hats and eyewear. Missing from the official README.',
    layers: [
      { name: 'Backdrop', variants: 6 },
      { name: 'Fur', variants: 33 },
      { name: 'Eyes', variants: 35 },
      { name: 'Bloodshot', variants: 11 },
      { name: 'Mouth', variants: 26 },
      { name: 'Eyewear', variants: 26 },
      { name: 'Hat', variants: 56 },
      { name: 'Face tattoo', variants: 21 },
      { name: 'Left arm tattoo', variants: 12 },
      { name: 'Right arm tattoo', variants: 14 },
      { name: 'Earring', variants: 15 },
    ],
    inAny: false,
    colorable: false,
    ownBackdrop: true,
  },
];

export interface BackgroundSet {
  readonly id: Background;
  readonly name: string;
  readonly scenes: number;
}

export const BACKGROUND_SETS: readonly BackgroundSet[] = [
  { id: 'bg1', name: 'Scenes 1', scenes: 13 },
  { id: 'bg2', name: 'Scenes 2', scenes: 7 },
];

export interface FormatInfo {
  readonly id: Format;
  readonly label: string;
  readonly mime: string;
  /** Can an <img> show it? */
  readonly displayable: boolean;
  readonly keepsTransparency: boolean;
  readonly note: string;
}

export const FORMAT_INFO: Readonly<Record<Format, FormatInfo>> = {
  png: { id: 'png', label: 'PNG', mime: 'image/png', displayable: true, keepsTransparency: true, note: 'Default. Transparent unless a background is set.' },
  jpg: { id: 'jpg', label: 'JPG', mime: 'image/jpeg', displayable: true, keepsTransparency: false, note: 'Smallest files. Transparency is flattened. .jpeg works too.' },
  gif: { id: 'gif', label: 'GIF', mime: 'image/gif', displayable: true, keepsTransparency: true, note: 'A single still frame, not an animation.' },
  bmp: { id: 'bmp', label: 'BMP', mime: 'image/bmp', displayable: true, keepsTransparency: false, note: 'Uncompressed, about 7× the size of the PNG. Transparency is flattened.' },
  webp: { id: 'webp', label: 'WebP', mime: 'image/webp', displayable: true, keepsTransparency: true, note: 'Modern and compact. Undocumented but supported.' },
  ppm: { id: 'ppm', label: 'PPM', mime: 'image/ppm', displayable: false, keepsTransparency: false, note: 'Raw Netpbm image. Browsers can’t display it; useful for image tooling.' },
  datauri: { id: 'datauri', label: 'Data URI', mime: 'text/plain', displayable: false, keepsTransparency: true, note: 'Returns text: data:image/png;base64,… ready to inline in HTML or CSS.' },
};

export function getSet(id: SetId): CharacterSet {
  const found = CHARACTER_SETS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown set: ${id}`);
  return found;
}

/** Product of every layer's variant count. */
export function combinations(set: CharacterSet): number {
  return set.layers.reduce((total, layer) => total * layer.variants, 1);
}

export function isSetId(value: unknown): value is SetId {
  return typeof value === 'string' && (SET_IDS as readonly string[]).includes(value);
}

export function isColor(value: unknown): value is Color {
  return typeof value === 'string' && (COLORS as readonly string[]).includes(value);
}

export function isBackground(value: unknown): value is Background {
  return typeof value === 'string' && (BACKGROUNDS as readonly string[]).includes(value);
}

export function isFormat(value: unknown): value is Format {
  return typeof value === 'string' && (FORMATS as readonly string[]).includes(value);
}

/** Sets that `set=any` draws from, in server order. */
export const ANY_POOL: readonly SetId[] = CHARACTER_SETS.filter((s) => s.inAny).map((s) => s.id);
