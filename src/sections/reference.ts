import { ANY_POOL, BACKGROUND_SETS, COLORS, FORMATS, MAX_SIZE, SET_IDS, getSet } from '../api/catalog';
import { h, type Children } from '../ui/dom';
import { section } from '../ui/section';

interface ParamRow {
  readonly name: string;
  readonly values: Children;
  readonly fallback: string;
  readonly does: Children;
}

const code = (s: string): HTMLElement => h('code', {}, s);
const list = (items: readonly string[]): Children => items.flatMap((v, i) => [i ? ', ' : null, code(v)]);

const PARAMS: readonly ParamRow[] = [
  { name: '/{text}', values: 'Any text', fallback: 'Required', does: 'Hashed with SHA-512. Same text, same image. Case-sensitive. Without it you get the homepage.' },
  { name: '.{ext}', values: list(FORMATS), fallback: 'png', does: ['Picks the output format. ', code('jpeg'), ' also works. Stripped before hashing unless ', code('ignoreext=false'), '.'] },
  { name: 'set', values: [list(SET_IDS), ', ', code('any')], fallback: 'set1', does: ['Character set. Unknown values fall back to ', code('set1'), ' silently.'] },
  { name: 'sets', values: 'Comma list, e.g. set2,set4', fallback: '—', does: ['The hash picks one of the listed sets. Overrides ', code('set'), '. Needs full names, and only works in the query string.'] },
  { name: 'color', values: list(COLORS), fallback: 'From hash', does: ['Robots only. Setting it forces ', code('set1'), ' even if another set is given.'] },
  { name: 'bgset', values: [list(BACKGROUND_SETS.map((b) => b.id)), ', ', code('any')], fallback: 'None', does: `Adds a background scene picked by the hash (${BACKGROUND_SETS.map((b) => `${b.scenes} in ${b.id}`).join(', ')}).` },
  { name: 'size', values: 'WIDTHxHEIGHT', fallback: '300x300', does: `Each side 1–${MAX_SIZE}. A side over ${MAX_SIZE} resets to 300. Parts are drawn at 1024px, so larger sizes upscale.` },
  { name: 'ignoreext', values: list(['true', 'false']), fallback: 'true', does: 'false hashes the extension too, and also stops it choosing the format: you always get PNG.' },
  { name: 'gravatar', values: list(['yes', 'hashed']), fallback: 'Off', does: 'yes: text is an email. hashed: text is its MD5. Redirects to the Gravatar if one exists, else returns the robohash.' },
];

const QUIRKS: readonly Children[] = [
  [code('set=any'), ` only picks from ${ANY_POOL.map((s) => getSet(s).name).join(', ')}. Humans and gorillas never appear.`],
  ['Set 6 (gorillas) is live but missing from the README. Gorillas draw their own backdrop, so ', code('bgset'), ' barely shows.'],
  [code('color'), ' beats ', code('set'), ': ', code('?set=set3&color=red'), ' returns a red robot, not a robot head.'],
  [code('sets'), ' needs full names. The homepage example ', code('?sets=1,3'), ' is silently ignored and returns set1.'],
  ['Path-style options must come after the text. ', code('/probe.png/set_set6'), ' matches ', code('/probe.png?set=set6'), ', but ', code('/set_set6/probe.png'), ' hashes “set_set6/probe” and gives a different gorilla.'],
  [code('.webp'), ', ', code('.gif'), ', ', code('.ppm'), ' and ', code('.datauri'), ' all work, though only PNG, JPG and BMP are documented. ', code('.datauri'), ' returns text with the content type image/datauri.'],
  ['JPG, BMP and PPM have no transparency, so set a background or expect filled corners.'],
  ['Unknown query parameters are ignored, so you can add your own cache-busting or tracking keys.'],
];

const SERVICE: readonly Children[] = [
  ['No API key. Responses come through Cloudflare with ', code('Cache-Control: max-age=315360000'), ' (ten years), so repeat requests are fast.'],
  [code('Access-Control-Allow-Origin: *'), ' is sent, so fetch(), canvas and the clipboard all work cross-origin.'],
  ['It’s a free, best-effort service. If you get errors or 429s, back off exponentially. For heavy use, run the Docker image (ghcr.io/e1ven/robohash).'],
  ['Art is CC-BY. Credit Robohash, for example: “Robots lovingly delivered by Robohash.org”.'],
];

export function reference(): HTMLElement {
  return section(
    {
      id: 'reference',
      title: 'Reference',
      intro: [
        'Base URL ',
        code('https://robohash.org/{text}{.ext}?{options}'),
        '. Options also work as path segments after the text, like ',
        code('/hello/set_set2/size_200x200'),
        '. Checked against the live service and the source code, December 2026.',
      ],
    },
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        { class: 'ref-table' },
        h(
          'thead',
          {},
          h('tr', {}, ['Option', 'Values', 'Default', 'What it does'].map((t) => h('th', { scope: 'col' }, t))),
        ),
        h(
          'tbody',
          {},
          PARAMS.map((p) => h('tr', {}, h('th', { scope: 'row' }, code(p.name)), h('td', {}, p.values), h('td', {}, p.fallback), h('td', {}, p.does))),
        ),
      ),
    ),
    h(
      'div',
      { class: 'ref-columns' },
      h('div', {}, h('h3', { class: 'subhead' }, 'Behaviour the docs leave out'), h('ul', { class: 'ref-list' }, QUIRKS.map((q) => h('li', {}, q)))),
      h('div', {}, h('h3', { class: 'subhead' }, 'Using the service'), h('ul', { class: 'ref-list' }, SERVICE.map((q) => h('li', {}, q)))),
    ),
  );
}

export function credits(): HTMLElement {
  return h(
    'footer',
    { class: 'credits' },
    h(
      'p',
      {},
      'Robots lovingly delivered by ',
      h('a', { href: 'https://robohash.org/' }, 'Robohash.org'),
      '. Artwork CC-BY: robots by Zikri Kader, monsters by Hrvoje Novakovic, robot heads by Julian Peter Arias, kittens by David Revoy, humans by Pablo Stanley (Avataaars), gorillas by OceanSlim.',
    ),
    h(
      'p',
      {},
      h('a', { href: 'https://github.com/e1ven/Robohash' }, 'Robohash source on GitHub'),
    ),
  );
}
