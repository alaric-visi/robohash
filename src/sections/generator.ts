import { BACKGROUNDS, CHARACTER_SETS, COLORS, SET_IDS, type Color } from '../api/catalog';
import { pick, randomSeeds } from '../api/seeds';
import type { BackgroundChoice, RobohashRequest, SetChoice } from '../api/url';
import { app } from '../state';
import { button, pillGroup } from '../ui/controls';
import { h, scrollToSection } from '../ui/dom';
import { altText, COLOR_SWATCH, describeRequest } from '../ui/format';
import { section } from '../ui/section';
import { tile } from '../ui/tile';

type BgOption = 'none' | BackgroundChoice;
type ColorOption = 'auto' | Color;
type CountOption = '12' | '24' | '48';

export interface Generator {
  readonly el: HTMLElement;
  /** Switch the generator to a set and regenerate. */
  showSet(set: SetChoice): void;
}

export function generator(onOpen: (req: RobohashRequest) => void): Generator {
  let set: SetChoice = 'set1';
  let bg: BgOption = 'none';
  let color: ColorOption = 'auto';
  let count: CountOption = '24';

  const grid = h('div', { class: 'contact-sheet', 'aria-live': 'polite', 'aria-busy': 'false' });
  const regenerate = button({ label: '', variant: 'solid', onClick: () => render() });

  const setPills = pillGroup<SetChoice>({
    legend: 'Set',
    options: [
      ...CHARACTER_SETS.map((s) => ({ value: s.id, label: s.name, title: s.id })),
      { value: 'any' as const, label: 'Any', title: 'set=any' },
    ],
    value: set,
    onChange: (v) => {
      set = v;
      syncColour();
      render();
    },
  });

  const bgPills = pillGroup<BgOption>({
    legend: 'Background',
    options: [
      { value: 'none', label: 'None' },
      { value: 'bg1', label: 'Scenes 1' },
      { value: 'bg2', label: 'Scenes 2' },
      { value: 'any', label: 'Any' },
    ],
    value: bg,
    onChange: (v) => {
      bg = v;
      render();
    },
  });

  const colorPills = pillGroup<ColorOption>({
    legend: 'Colour (Robots only)',
    options: [
      { value: 'auto', label: 'From hash' },
      ...COLORS.map((c) => ({ value: c, label: c[0]!.toUpperCase() + c.slice(1), swatch: COLOR_SWATCH[c] })),
    ],
    value: color,
    onChange: (v) => {
      color = v;
      render();
    },
    compact: true,
  });

  const countPills = pillGroup<CountOption>({
    legend: 'How many',
    options: [
      { value: '12', label: '12' },
      { value: '24', label: '24' },
      { value: '48', label: '48' },
    ],
    value: count,
    onChange: (v) => {
      count = v;
      render();
    },
    compact: true,
  });

  function syncColour(): void {
    colorPills.el.hidden = set !== 'set1' || app.get().crazy;
  }

  function requestFor(seed: string, crazy: boolean): RobohashRequest {
    if (crazy) {
      // Crazy mode: every tile rolls its own set, colour and scene.
      const s = pick(SET_IDS);
      const c = s === 'set1' && Math.random() < 0.6 ? pick(COLORS) : undefined;
      const b = Math.random() < 0.55 ? pick([...BACKGROUNDS, 'any'] as const) : undefined;
      return { text: seed, set: s, ...(c ? { color: c } : {}), ...(b ? { bgset: b } : {}) };
    }
    return {
      text: seed,
      set,
      ...(set === 'set1' && color !== 'auto' ? { color } : {}),
      ...(bg !== 'none' ? { bgset: bg } : {}),
    };
  }

  function render(): void {
    const crazy = app.get().crazy;
    const noun = crazy || set === 'any' ? 'characters' : CHARACTER_SETS.find((s) => s.id === set)!.name.toLowerCase();
    regenerate.textContent = `Generate new ${noun}`;
    grid.setAttribute('aria-busy', 'true');
    grid.replaceChildren(
      ...randomSeeds(Number(count)).map((seed) => {
        const req = requestFor(seed, crazy);
        return tile({
          request: req,
          alt: altText(req),
          title: seed,
          meta: describeRequest(req),
          sizes: '(max-width: 640px) 45vw, 200px',
          onOpen,
          tilt: crazy ? Math.round((Math.random() - 0.5) * 8) : 0,
        });
      }),
    );
    grid.setAttribute('aria-busy', 'false');
  }

  app.subscribe((s, prev) => {
    if (s.crazy !== prev.crazy) {
      syncColour();
      setPills.setDisabled(s.crazy);
      bgPills.setDisabled(s.crazy);
      render();
    }
  });

  const el = section(
    {
      id: 'generator',
      title: 'Generator',
      intro: 'Every tile is a random seed run through the API. Select a tile to open it in the URL builder.',
    },
    h('div', { class: 'toolbar' }, setPills.el, bgPills.el, colorPills.el, countPills.el, h('div', { class: 'toolbar__go' }, regenerate)),
    grid,
  );

  syncColour();
  render();

  return {
    el,
    showSet(next) {
      set = next;
      setPills.set(next);
      if (app.get().crazy) app.set({ crazy: false });
      else {
        syncColour();
        render();
      }
      scrollToSection(el);
    },
  };
}
