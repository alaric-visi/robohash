export interface LoaderPalette {
  readonly block: string;
  readonly joint: string;
  readonly sky: string;
  readonly ground: string;
}

export const PALETTES = {
  /** Ink-on-paper, matching the GRIDS styling. */
  mono: { block: '#1a1a1a', joint: '#8f8f8f', sky: '#ffffff', ground: '#9a9a9a' },
  /** The original loader's slate and gold, used in Crazy mode. */
  crazy: { block: '#3b4258', joint: '#f2c230', sky: '#cdd6ff', ground: '#2a3050' },
} satisfies Record<string, LoaderPalette>;

export type PaletteName = keyof typeof PALETTES;
