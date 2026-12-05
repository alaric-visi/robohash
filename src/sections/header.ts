import { app } from '../state';
import { onOffToggle } from '../ui/controls';
import { h } from '../ui/dom';

const LINKS = [
  ['#generator', 'Generator'],
  ['#sets', 'Sets'],
  ['#same-text', 'Same text'],
  ['#builder', 'Builder'],
  ['#reference', 'Reference'],
] as const;

export function header(): HTMLElement {
  const grid = onOffToggle({ label: 'Grid:', value: app.get().grid, onChange: (on) => app.set({ grid: on }) });
  const crazy = onOffToggle({ label: 'Crazy mode:', value: app.get().crazy, onChange: (on) => app.set({ crazy: on }) });
  app.subscribe((s) => {
    grid.set(s.grid ? 'on' : 'off');
    crazy.set(s.crazy ? 'on' : 'off');
  });

  return h(
    'header',
    { class: 'topbar' },
    h('a', { class: 'brand', href: '#top' }, h('span', { class: 'brand__square', 'aria-hidden': 'true' }), 'Robohash'),
    h(
      'nav',
      { class: 'crumbs', 'aria-label': 'Sections' },
      LINKS.flatMap(([href, label], i) => [
        i > 0 ? h('span', { class: 'crumbs__sep', 'aria-hidden': 'true' }, ' / ') : null,
        h('a', { href }, label),
      ]),
    ),
    h('div', { class: 'switches' }, grid.el, crazy.el),
    h('p', { class: 'byline' }, 'Robohash Explorer ©2026'),
  );
}
