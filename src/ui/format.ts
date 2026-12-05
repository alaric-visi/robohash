import { BACKGROUND_SETS, getSet, type Color } from '../api/catalog';
import type { BackgroundChoice, RobohashRequest, SetChoice } from '../api/url';

const full = new Intl.NumberFormat('en-GB');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const formatNumber = (n: number): string => full.format(n);
export const formatCompact = (n: number): string => compact.format(n);

/** Approximate swatches for set1's ten colours. */
export const COLOR_SWATCH: Readonly<Record<Color, string>> = {
  blue: '#3f7fd9',
  brown: '#8a5a33',
  green: '#3e9b4f',
  grey: '#8c8c8c',
  orange: '#ef8a25',
  pink: '#f19bc5',
  purple: '#8457c9',
  red: '#d43c3c',
  white: '#ffffff',
  yellow: '#f2d12f',
};

export function setLabel(set: SetChoice | undefined): string {
  if (!set) return 'Robots';
  return set === 'any' ? 'Any set' : getSet(set).name;
}

export function backgroundLabel(bg: BackgroundChoice | undefined): string {
  if (!bg) return 'No background';
  if (bg === 'any') return 'Any scene';
  return BACKGROUND_SETS.find((b) => b.id === bg)?.name ?? bg;
}

/** Short caption like "Robots, red / Scenes 1". */
export function describeRequest(req: RobohashRequest): string {
  const parts = [req.color ? `${setLabel('set1')}, ${req.color}` : setLabel(req.set)];
  if (req.bgset) parts.push(backgroundLabel(req.bgset));
  return parts.join(' / ');
}

export function altText(req: RobohashRequest): string {
  const kind = req.color ? 'robot' : req.set && req.set !== 'any' ? getSet(req.set).noun : req.set === 'any' ? 'character' : 'robot';
  return `Robohash ${kind} for “${req.text}”`;
}
