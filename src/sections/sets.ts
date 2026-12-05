import { CHARACTER_SETS, combinations, type CharacterSet, type SetId } from '../api/catalog';
import { randomSeeds } from '../api/seeds';
import type { RobohashRequest } from '../api/url';
import { button } from '../ui/controls';
import { h } from '../ui/dom';
import { altText, formatCompact, formatNumber } from '../ui/format';
import { section } from '../ui/section';
import { tile } from '../ui/tile';

const SAMPLES = 5;

function facts(set: CharacterSet): string[] {
  const out: string[] = [];
  if (set.id === 'set1') out.push('Default set');
  if (set.colorable) out.push('Takes color=');
  out.push(set.inAny ? 'Included in set=any' : 'Never picked by set=any');
  if (set.ownBackdrop) out.push('Has its own backdrop');
  return out;
}

function row(set: CharacterSet, onOpen: (req: RobohashRequest) => void, onShow: (id: SetId) => void): HTMLElement {
  const total = combinations(set);
  const samples = h('div', { class: 'set-row__samples' });

  const fill = (): void => {
    samples.replaceChildren(
      ...randomSeeds(SAMPLES).map((seed) => {
        const req: RobohashRequest = { text: seed, set: set.id };
        return tile({ request: req, alt: `${altText(req)}`, openLabel: `Open ${seed} in the URL builder`, sizes: '(max-width: 640px) 30vw, 150px', widths: [150, 300], onOpen });
      }),
    );
  };
  fill();

  return h(
    'article',
    { class: 'set-row', 'aria-labelledby': `${set.id}-name` },
    h(
      'div',
      { class: 'set-row__name' },
      h('h3', { id: `${set.id}-name` }, set.name),
      h('code', {}, `set=${set.id}`),
    ),
    h(
      'div',
      { class: 'set-row__about' },
      h('p', {}, set.blurb),
      h(
        'p',
        { class: 'set-row__artist' },
        'Art by ',
        set.artistUrl ? h('a', { href: set.artistUrl, rel: 'noopener', target: '_blank' }, set.artist) : set.artist,
      ),
      h(
        'p',
        { class: 'set-row__total' },
        h('strong', {}, formatCompact(total)),
        ' combinations',
        h('span', { class: 'set-row__exact' }, ` (${formatNumber(total)})`),
      ),
      h('ul', { class: 'set-row__facts' }, facts(set).map((f) => h('li', {}, f))),
      h(
        'details',
        { class: 'set-row__layers' },
        h('summary', {}, `${set.layers.length} layers`),
        h(
          'table',
          {},
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Layer'), h('th', { scope: 'col' }, 'Drawings'))),
          h(
            'tbody',
            {},
            set.layers.map((l) => h('tr', {}, h('td', {}, l.name), h('td', {}, String(l.variants)))),
          ),
        ),
      ),
      h(
        'div',
        { class: 'set-row__actions' },
        button({ label: `Show 24 ${set.name.toLowerCase()}`, onClick: () => onShow(set.id) }),
        button({ label: 'New samples', variant: 'text', onClick: fill }),
      ),
    ),
    samples,
  );
}

export function sets(onOpen: (req: RobohashRequest) => void, onShow: (id: SetId) => void): HTMLElement {
  return section(
    {
      id: 'sets',
      title: 'Sets',
      intro:
        'Six sets are live on robohash.org. The README lists five; the gorillas in set6 only appear on the homepage. Each image is assembled from layered drawings, one per layer, chosen by the hash.',
    },
    h('div', { class: 'set-list' }, CHARACTER_SETS.map((s) => row(s, onOpen, onShow))),
  );
}
