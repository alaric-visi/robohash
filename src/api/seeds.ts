/** Readable random seeds like "brass-otter-417", so tiles are easy to talk about and reproduce. */

const ADJECTIVES = [
  'brass', 'quiet', 'neon', 'tidy', 'rusty', 'lunar', 'spare', 'oblique', 'tiny', 'loud',
  'polite', 'feral', 'gilded', 'analog', 'civic', 'modular', 'plural', 'solar', 'velvet', 'wired',
  'boxy', 'humming', 'magnetic', 'paper', 'chrome', 'woolly', 'static', 'nimble', 'grand', 'sly',
] as const;

const NOUNS = [
  'otter', 'piston', 'comet', 'ledger', 'sprocket', 'harbor', 'pixel', 'beacon', 'meadow', 'circuit',
  'walrus', 'atlas', 'kettle', 'vector', 'badger', 'signal', 'marble', 'ferry', 'orbit', 'gasket',
  'heron', 'dynamo', 'parcel', 'tram', 'lantern', 'gear', 'moth', 'radio', 'boiler', 'quokka',
] as const;

export type Random = () => number;

/** Small, fast, seedable PRNG (mulberry32) for repeatable tests and shuffles. */
export function seededRandom(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(items: readonly T[], random: Random = Math.random): T {
  if (items.length === 0) throw new Error('pick() needs at least one item');
  return items[Math.floor(random() * items.length)] as T;
}

export function randomSeed(random: Random = Math.random): string {
  const n = Math.floor(random() * 1000);
  return `${pick(ADJECTIVES, random)}-${pick(NOUNS, random)}-${n}`;
}

export function randomSeeds(count: number, random: Random = Math.random): string[] {
  const seen = new Set<string>();
  while (seen.size < count) seen.add(randomSeed(random));
  return [...seen];
}
