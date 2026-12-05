import { describe, expect, it } from 'vitest';
import { buildUrl, explain, hasLeadingPathOptions, normaliseSize, parseUrl, type RobohashRequest } from '../src/api/url';

describe('buildUrl', () => {
  it('builds the plain default URL', () => {
    expect(buildUrl({ text: 'hello' })).toBe('https://robohash.org/hello');
  });

  it('omits set1 and 300x300 because they are server defaults', () => {
    expect(buildUrl({ text: 'hello', set: 'set1', size: 300 })).toBe('https://robohash.org/hello');
  });

  it('adds the format as an extension', () => {
    expect(buildUrl({ text: 'hello', format: 'webp' })).toBe('https://robohash.org/hello.webp');
  });

  it('writes options in a stable order', () => {
    expect(
      buildUrl({ text: 'a', set: 'set2', bgset: 'bg1', size: { width: 64, height: 32 }, ignoreext: false, gravatar: 'yes' }),
    ).toBe('https://robohash.org/a?set=set2&bgset=bg1&size=64x32&ignoreext=false&gravatar=yes');
  });

  it('keeps sets comma-separated and readable', () => {
    expect(buildUrl({ text: 'a', sets: ['set2', 'set4'] })).toBe('https://robohash.org/a?sets=set2,set4');
  });

  it('encodes text but keeps @ readable for emails', () => {
    expect(buildUrl({ text: 'me@example.com' })).toBe('https://robohash.org/me@example.com');
    expect(buildUrl({ text: 'a b/c?' })).toBe('https://robohash.org/a%20b%2Fc%3F');
  });

  it('falls back to a placeholder for empty text instead of hitting the homepage', () => {
    expect(buildUrl({ text: '   ' })).toBe('https://robohash.org/robohash');
  });

  it('puts path-style options after the text so the hash is unchanged', () => {
    expect(buildUrl({ text: 'probe', format: 'png', set: 'set6', bgset: 'bg2', size: 64, style: 'path' })).toBe(
      'https://robohash.org/probe.png/set_set6/bgset_bg2/size_64x64',
    );
  });

  it('keeps sets in the query string in path style', () => {
    expect(buildUrl({ text: 'p', sets: ['set1', 'set3'], bgset: 'any', style: 'path' })).toBe(
      'https://robohash.org/p/bgset_any?sets=set1,set3',
    );
  });

  it('supports a self-hosted origin', () => {
    expect(buildUrl({ text: 'x', origin: 'http://localhost:8080/' })).toBe('http://localhost:8080/x');
  });
});

describe('normaliseSize', () => {
  it('clamps to the 1–4096 range', () => {
    expect(normaliseSize(5000)).toEqual({ width: 4096, height: 4096 });
    expect(normaliseSize({ width: 0, height: -3 })).toEqual({ width: 1, height: 1 });
    expect(normaliseSize(Number.NaN)).toEqual({ width: 300, height: 300 });
  });
});

describe('parseUrl', () => {
  const roundTrip = (req: RobohashRequest): RobohashRequest => parseUrl(buildUrl(req));

  it('reads query-style URLs', () => {
    expect(parseUrl('https://robohash.org/hello.jpg?set=set4&bgset=bg2&size=120x80')).toEqual({
      text: 'hello',
      set: 'set4',
      bgset: 'bg2',
      size: { width: 120, height: 80 },
      format: 'jpg',
    });
  });

  it('reads path-style URLs in either order', () => {
    expect(parseUrl('https://robohash.org/set_set3/bgset_bg1/3.14159?size=500x500')).toMatchObject({
      text: '3.14159',
      set: 'set3',
      bgset: 'bg1',
      style: 'path',
    });
  });

  it('normalises .jpeg to jpg', () => {
    expect(parseUrl('https://robohash.org/x.jpeg').format).toBe('jpg');
  });

  it('drops unknown values', () => {
    expect(parseUrl('https://robohash.org/x?set=set9&color=teal&sets=1,3')).toEqual({ text: 'x' });
  });

  it('round-trips everything buildUrl can express', () => {
    const req: RobohashRequest = {
      text: 'me@example.com',
      set: 'any',
      color: 'red',
      bgset: 'any',
      size: { width: 10, height: 20 },
      format: 'gif',
      ignoreext: false,
      gravatar: 'hashed',
    };
    expect(roundTrip(req)).toEqual(req);
    expect(roundTrip({ ...req, style: 'path' })).toEqual({ ...req, style: 'path' });
  });
});

describe('explain', () => {
  const texts = (req: RobohashRequest): string[] => explain(req).map((n) => n.text);

  it('warns that colour overrides the set', () => {
    expect(texts({ text: 'a', set: 'set3', color: 'red' })[0]).toMatch(/forces Robots/);
  });

  it('explains which sets "any" can pick', () => {
    expect(texts({ text: 'a', set: 'any' }).join(' ')).toMatch(/Humans and gorillas are never chosen/);
  });

  it('flags formats without transparency', () => {
    expect(texts({ text: 'a', format: 'jpg' }).join(' ')).toMatch(/transparency/);
    expect(texts({ text: 'a', format: 'jpg', bgset: 'bg1' }).join(' ')).not.toMatch(/transparency/);
  });

  it('explains that ignoreext=false pins the format to PNG', () => {
    expect(texts({ text: 'a', format: 'jpg', ignoreext: false }).join(' ')).toMatch(/returns PNG/);
  });

  it('notes the gorilla backdrop', () => {
    expect(texts({ text: 'a', set: 'set6', bgset: 'bg1' }).join(' ')).toMatch(/own backdrop/);
  });
});

describe('hasLeadingPathOptions', () => {
  it('spots options placed before the text', () => {
    expect(hasLeadingPathOptions('https://robohash.org/set_set6/probe.png')).toBe(true);
    expect(hasLeadingPathOptions('https://robohash.org/probe.png/set_set6')).toBe(false);
    expect(hasLeadingPathOptions('https://robohash.org/set_set6')).toBe(false);
  });
});
