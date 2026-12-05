import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/sections.css';

import { setLoaderPalette } from './loader';
import { builder } from './sections/builder';
import { generator } from './sections/generator';
import { header } from './sections/header';
import { hero } from './sections/hero';
import { credits, reference } from './sections/reference';
import { sameText } from './sections/sameText';
import { sets } from './sections/sets';
import { app } from './state';
import { h } from './ui/dom';

function gridOverlay(): HTMLElement {
  return h(
    'div',
    { class: 'grid-overlay', 'aria-hidden': 'true' },
    h('div', { class: 'grid-overlay__inner' }, Array.from({ length: 12 }, () => h('span', {}))),
  );
}

function mount(root: HTMLElement): void {
  const build = builder();
  const gen = generator((req) => build.open(req));

  root.replaceChildren(
    h('a', { class: 'skip-link', href: '#generator' }, 'Skip to the generator'),
    header(),
    h('main', {}, hero(), gen.el, sets((req) => build.open(req), (id) => gen.showSet(id)), sameText((req) => build.open(req)), build.el, reference()),
    credits(),
    gridOverlay(),
  );

  const apply = (): void => {
    const { grid, crazy } = app.get();
    document.documentElement.dataset.grid = grid ? 'on' : 'off';
    document.documentElement.dataset.crazy = crazy ? 'on' : 'off';
    setLoaderPalette(crazy ? 'crazy' : 'mono');
  };
  app.subscribe(apply);
  apply();

  // "g" toggles the layout grid, like the style guide's switch.
  document.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    if (e.key !== 'g' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    app.set((s) => ({ grid: !s.grid }));
  });
}

const root = document.getElementById('app');
if (root) mount(root);
