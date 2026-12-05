/**
 * Public entry for the block loader. Three.js is loaded lazily on first use,
 * so it never blocks the first paint; tiles show a plain placeholder until then.
 */
import type { BlockLoader } from './blockLoader';
import { PALETTES, type PaletteName } from './palettes';

let engine: BlockLoader | null = null;
let loading: Promise<BlockLoader> | null = null;
let palette: PaletteName = 'mono';

function load(): Promise<BlockLoader> {
  loading ??= import('./blockLoader').then(({ BlockLoader }) => {
    engine = BlockLoader.shared();
    engine.setPalette(PALETTES[palette]);
    return engine;
  });
  return loading;
}

/** Draw the loader into `canvas` until the returned function is called. */
export function registerLoader(canvas: HTMLCanvasElement): () => void {
  if (engine) return engine.register(canvas);
  let cancelled = false;
  let unregister: (() => void) | undefined;
  void load().then((e) => {
    if (!cancelled) unregister = e.register(canvas);
  });
  return () => {
    cancelled = true;
    unregister?.();
  };
}

export function setLoaderPalette(name: PaletteName): void {
  palette = name;
  engine?.setPalette(PALETTES[name]);
}
