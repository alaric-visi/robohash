import {
  ANY_POOL,
  DEFAULT_SIZE,
  MAX_SIZE,
  ROBOHASH_ORIGIN,
  getSet,
  isBackground,
  isColor,
  isFormat,
  isSetId,
  type Background,
  type Color,
  type Format,
  type SetId,
} from './catalog';

export type SetChoice = SetId | 'any';
export type BackgroundChoice = Background | 'any';
export type GravatarMode = 'yes' | 'hashed';
export type ParamStyle = 'query' | 'path';

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** One Robohash image request. Only `text` is required. */
export interface RobohashRequest {
  /** The text to hash. Same text + same options = same image, forever. */
  readonly text: string;
  readonly set?: SetChoice;
  /** Let the hash choose between several sets. Overrides `set`. Query-string only. */
  readonly sets?: readonly SetId[];
  /** Robots (set1) only. Setting a colour forces set1. */
  readonly color?: Color;
  readonly bgset?: BackgroundChoice;
  /** Square size in px, or width/height. Each side 1–4096. */
  readonly size?: number | Size;
  /** Output format, sent as the file extension. Omit for PNG. */
  readonly format?: Format;
  /** `false` hashes the extension too. Default `true`. */
  readonly ignoreext?: boolean;
  readonly gravatar?: GravatarMode;
  /** `query` (?set=set2) or `path` (/set_set2). Default `query`. */
  readonly style?: ParamStyle;
  readonly origin?: string;
}

/** Clamp a size to what the server accepts. Out-of-range sides reset to 300 server-side; we clamp instead. */
export function normaliseSize(size: number | Size | undefined): Size | undefined {
  if (size === undefined) return undefined;
  const raw = typeof size === 'number' ? { width: size, height: size } : size;
  const clamp = (n: number): number => {
    if (!Number.isFinite(n)) return DEFAULT_SIZE;
    return Math.min(MAX_SIZE, Math.max(1, Math.round(n)));
  };
  return { width: clamp(raw.width), height: clamp(raw.height) };
}

/**
 * Encode the text for the URL path. Slashes are encoded too, though the server
 * decodes them and treats `key_value` segments as options, so avoid slashes.
 */
export function encodeText(text: string): string {
  return encodeURIComponent(text).replace(/%40/g, '@');
}

interface Param {
  readonly key: 'set' | 'sets' | 'color' | 'bgset' | 'size' | 'ignoreext' | 'gravatar';
  readonly value: string;
  /** `sets` isn't recognised as a path segment. */
  readonly pathable: boolean;
}

const encodeParam = (p: Param): string => `${p.key}=${encodeURIComponent(p.value).replace(/%2C/g, ',')}`;

function collectParams(req: RobohashRequest): Param[] {
  const params: Param[] = [];
  if (req.set && req.set !== 'set1') params.push({ key: 'set', value: req.set, pathable: true });
  if (req.sets && req.sets.length > 0) params.push({ key: 'sets', value: req.sets.join(','), pathable: false });
  if (req.color) params.push({ key: 'color', value: req.color, pathable: true });
  if (req.bgset) params.push({ key: 'bgset', value: req.bgset, pathable: true });
  const size = normaliseSize(req.size);
  if (size && !(size.width === DEFAULT_SIZE && size.height === DEFAULT_SIZE)) {
    params.push({ key: 'size', value: `${size.width}x${size.height}`, pathable: true });
  }
  if (req.ignoreext === false) params.push({ key: 'ignoreext', value: 'false', pathable: true });
  if (req.gravatar) params.push({ key: 'gravatar', value: req.gravatar, pathable: true });
  return params;
}

/**
 * Build a robohash.org URL.
 *
 * In path style, options go *after* the text. If they come first, the server
 * leaves the first one in the hashed string and you get a different image.
 */
export function buildUrl(req: RobohashRequest): string {
  const origin = (req.origin ?? ROBOHASH_ORIGIN).replace(/\/+$/, '');
  const text = req.text.trim() === '' ? 'robohash' : req.text;
  const ext = req.format ? `.${req.format}` : '';
  const params = collectParams(req);

  if (req.style === 'path') {
    const segments = params.filter((p) => p.pathable).map((p) => `/${p.key}_${p.value}`);
    const query = params.filter((p) => !p.pathable).map(encodeParam);
    return `${origin}/${encodeText(text)}${ext}${segments.join('')}${query.length ? `?${query.join('&')}` : ''}`;
  }

  const query = params.map(encodeParam);
  return `${origin}/${encodeText(text)}${ext}${query.length ? `?${query.join('&')}` : ''}`;
}

const PATH_KEYS = new Set(['gravatar', 'ignoreext', 'size', 'set', 'bgset', 'color']);

/** Parse a robohash URL (either style) back into a request. Unknown values are dropped. */
export function parseUrl(input: string): RobohashRequest {
  const url = new URL(input, ROBOHASH_ORIGIN);
  const values = new Map<string, string>();
  for (const [k, v] of url.searchParams) values.set(k, v);

  const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const textParts: string[] = [];
  let usedPath = false;
  for (const seg of segments) {
    const pair = seg.split('_');
    if (pair.length === 2 && pair[0] && PATH_KEYS.has(pair[0])) {
      values.set(pair[0], pair[1] ?? '');
      usedPath = true;
    } else {
      textParts.push(seg);
    }
  }

  let text = textParts.join('/');
  let format: Format | undefined;
  const dot = text.lastIndexOf('.');
  if (dot > 0) {
    const ext = text.slice(dot + 1).toLowerCase();
    const normalised = ext === 'jpeg' ? 'jpg' : ext;
    if (isFormat(normalised)) {
      format = normalised;
      text = text.slice(0, dot);
    }
  }

  const set = values.get('set');
  const sets = values.get('sets')?.split(',').filter(isSetId);
  const color = values.get('color');
  const bgset = values.get('bgset');
  const sizeMatch = /^(\d+)x(\d+)$/.exec(values.get('size') ?? '');
  const gravatar = values.get('gravatar')?.toLowerCase();

  return {
    text,
    ...(set === 'any' || isSetId(set) ? { set } : {}),
    ...(sets && sets.length ? { sets } : {}),
    ...(isColor(color) ? { color } : {}),
    ...(bgset === 'any' || isBackground(bgset) ? { bgset } : {}),
    ...(sizeMatch ? { size: { width: Number(sizeMatch[1]), height: Number(sizeMatch[2]) } } : {}),
    ...(format ? { format } : {}),
    ...(values.get('ignoreext')?.toLowerCase() === 'false' ? { ignoreext: false } : {}),
    ...(gravatar === 'yes' || gravatar === 'hashed' ? { gravatar } : {}),
    ...(usedPath ? { style: 'path' as const } : {}),
  };
}

/**
 * True when a path-style URL puts options before the text, e.g. /set_set3/hello.
 * The server keeps the first such segment in the hashed text, so the image
 * differs from the same options written after the text.
 */
export function hasLeadingPathOptions(input: string): boolean {
  const segments = new URL(input, ROBOHASH_ORIGIN).pathname.split('/').filter(Boolean);
  const first = segments[0]?.split('_');
  return segments.length > 1 && first?.length === 2 && PATH_KEYS.has(first[0] ?? '');
}

export interface Explanation {
  readonly tone: 'info' | 'warn';
  readonly text: string;
}

/** Plain-language notes on what the server will actually do with a request. */
export function explain(req: RobohashRequest): Explanation[] {
  const notes: Explanation[] = [];
  const size = normaliseSize(req.size);

  if (req.color && req.set && req.set !== 'set1') {
    notes.push({ tone: 'warn', text: `A colour forces Robots (set1), so “${setName(req.set)}” is ignored.` });
  } else if (req.sets && req.sets.length > 1) {
    notes.push({ tone: 'info', text: `The hash picks one of ${req.sets.map((s) => getSet(s).name).join(', ')}. This overrides “set”.` });
  } else if (req.set === 'any') {
    notes.push({ tone: 'info', text: `“any” picks from ${ANY_POOL.map((s) => getSet(s).name).join(', ')}. Humans and gorillas are never chosen.` });
  }

  const effectiveSet: SetChoice = req.color ? 'set1' : req.sets?.length === 1 ? req.sets[0]! : req.set ?? 'set1';
  if (effectiveSet === 'set1' && !req.color && !(req.sets && req.sets.length > 1)) {
    notes.push({ tone: 'info', text: 'Robots get a colour from the hash unless you choose one.' });
  }
  if (effectiveSet === 'set6' && req.bgset) {
    notes.push({ tone: 'warn', text: 'Gorillas bring their own backdrop, which covers most of the background scene.' });
  }
  if (req.format && !FORMAT_KEEPS_ALPHA.has(req.format) && !req.bgset) {
    notes.push({ tone: 'info', text: `${req.format.toUpperCase()} can’t store transparency, so empty areas are filled.` });
  }
  if (req.ignoreext === false && req.format && req.format !== 'png') {
    notes.push({ tone: 'warn', text: 'With ignoreext=false the extension becomes part of the text, and the server returns PNG whatever the extension says.' });
  }
  if (req.format === 'datauri') notes.push({ tone: 'info', text: 'The response is text (a base64 data URI), not an image file.' });
  if (req.format === 'ppm') notes.push({ tone: 'info', text: 'PPM downloads fine but browsers can’t display it.' });
  if (req.gravatar) {
    notes.push({
      tone: 'info',
      text:
        req.gravatar === 'yes'
          ? 'If this email has a Gravatar, the server redirects to it. If not, you get the Robohash.'
          : 'The text should be an MD5 email hash. If it has a Gravatar, the server redirects to it.',
    });
  }
  if (size && (size.width > 1024 || size.height > 1024)) {
    notes.push({ tone: 'info', text: 'Parts are drawn at 1024px, so sizes above that are upscaled.' });
  }
  if (size && size.width !== size.height) {
    notes.push({ tone: 'info', text: 'Non-square sizes stretch the image. The server doesn’t crop or pad.' });
  }
  if (/\//.test(req.text)) {
    notes.push({ tone: 'warn', text: 'Slashes in the text can be read as options. Replace them if the image looks wrong.' });
  }
  return notes;
}

const FORMAT_KEEPS_ALPHA = new Set<Format>(['png', 'gif', 'webp', 'datauri']);

export function setName(choice: SetChoice): string {
  return choice === 'any' ? 'Any' : getSet(choice).name;
}
