import { describe, expect, it } from 'vitest';
import { ANY_POOL, CHARACTER_SETS, COLORS, FORMATS, SET_IDS, combinations, getSet } from '../src/api/catalog';
import { randomSeed, randomSeeds, seededRandom } from '../src/api/seeds';
import { buildCells, cycleLength, timing } from '../src/loader/shape';

describe('catalog', () => {
  it('describes all six live sets in order', () => {
    expect(CHARACTER_SETS.map((s) => s.id)).toEqual([...SET_IDS]);
  });

  it('matches the server: set=any uses the first four sets only', () => {
    expect(ANY_POOL).toEqual(['set1', 'set2', 'set3', 'set4']);
  });

  it('has ten robot colours and seven formats', () => {
    expect(COLORS).toHaveLength(10);
    expect(FORMATS).toHaveLength(7);
  });

  it('computes combinations from the layer counts in the repo', () => {
    expect(combinations(getSet('set1'))).toBe(1_000_000);
    expect(combinations(getSet('set2'))).toBe(16_000_000);
    expect(combinations(getSet('set3'))).toBe(12_830_400);
    expect(combinations(getSet('set4'))).toBe(360_000);
  });

  it('throws for an unknown set', () => {
    // @ts-expect-error deliberately invalid
    expect(() => getSet('set7')).toThrow();
  });
});

describe('seeds', () => {
  it('is repeatable with a seeded PRNG', () => {
    expect(randomSeed(seededRandom(42))).toBe(randomSeed(seededRandom(42)));
  });

  it('looks like adjective-noun-number', () => {
    expect(randomSeed(seededRandom(1))).toMatch(/^[a-z]+-[a-z]+-\d{1,3}$/);
  });

  it('returns unique seeds', () => {
    const seeds = randomSeeds(48, seededRandom(7));
    expect(new Set(seeds).size).toBe(48);
  });
});

describe('loader shape', () => {
  const cells = buildCells();

  it('builds the RH monogram with shared spine joints', () => {
    expect(cells.length).toBe(32);
    expect(cells.filter((c) => c.shared).map((c) => c.r).sort()).toEqual([0, 1, 2, 3, 6]);
  });

  it('assembles R, then the spine, then H', () => {
    const groups = cells.map((c) => (c.shared ? 1 : c.inR ? 0 : 2));
    expect(groups).toEqual([...groups].sort((a, b) => a - b));
  });

  it('holds longer when motion is reduced', () => {
    expect(cycleLength(cells.length, timing(true)).cycle).toBeGreaterThan(cycleLength(cells.length, timing(false)).cycle);
  });
});
