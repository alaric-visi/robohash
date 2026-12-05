import { BACKGROUND_SETS, CHARACTER_SETS, COLORS } from '../api/catalog';
import { randomSeed } from '../api/seeds';
import type { RobohashRequest } from '../api/url';
import { button } from '../ui/controls';
import { debounce, h } from '../ui/dom';
import { altText, COLOR_SWATCH } from '../ui/format';
import { section } from '../ui/section';
import { tile } from '../ui/tile';

const COLUMNS = [{ id: undefined, name: 'No background' }, ...BACKGROUND_SETS.map((b) => ({ id: b.id, name: b.name }))];

/**
 * One text across every set, background and colour. Shows that the hash is
 * stable: changing an option swaps only that layer.
 */
export function sameText(onOpen: (req: RobohashRequest) => void): HTMLElement {
  let text = 'hello@example.com';

  const matrix = h('div', { class: 'matrix', role: 'table', 'aria-label': 'One text in every set and background' });
  const colours = h('div', { class: 'colour-strip' });

  const input = h('input', {
    type: 'text',
    id: 'same-text-input',
    class: 'field__input field__input--large',
    value: text,
    autocomplete: 'off',
    spellcheck: false,
    oninput: debounce(() => {
      text = input.value.trim() || 'robohash';
      render();
    }, 350),
  });

  const cell = (req: RobohashRequest): HTMLElement =>
    tile({ request: req, alt: altText(req), sizes: '(max-width: 640px) 28vw, 180px', widths: [150, 300, 600], onOpen });

  function render(): void {
    matrix.replaceChildren(
      h(
        'div',
        { class: 'matrix__row matrix__row--head', role: 'row' },
        h('span', { role: 'columnheader', class: 'matrix__corner' }, 'Set'),
        COLUMNS.map((c) => h('span', { role: 'columnheader' }, c.name)),
      ),
      ...CHARACTER_SETS.map((set) =>
        h(
          'div',
          { class: 'matrix__row', role: 'row' },
          h('span', { role: 'rowheader', class: 'matrix__label' }, set.name, h('code', {}, set.id)),
          COLUMNS.map((col) =>
            h('div', { role: 'cell' }, cell({ text, set: set.id, ...(col.id ? { bgset: col.id } : {}) })),
          ),
        ),
      ),
    );

    colours.replaceChildren(
      ...COLORS.map((c) =>
        h(
          'div',
          { class: 'colour-strip__item' },
          tile({ request: { text, color: c }, alt: `${c} robot for “${text}”`, sizes: '120px', widths: [150, 300], onOpen }),
          h('p', {}, h('span', { class: 'pill__swatch', style: { '--swatch': COLOR_SWATCH[c] }, 'aria-hidden': 'true' }), c),
        ),
      ),
    );
  }

  render();

  return section(
    {
      id: 'same-text',
      title: 'Same text',
      intro:
        'The same text always gives the same character. A background only adds a scene behind it. Changing the set swaps the artwork, and changing a robot’s colour picks a different robot, because each colour folder orders its parts differently. Try your own name or email.',
    },
    h(
      'div',
      { class: 'field field--inline' },
      h('label', { for: 'same-text-input', class: 'field__label' }, 'Text to hash'),
      input,
      button({
        label: 'Random text',
        variant: 'text',
        onClick: () => {
          input.value = randomSeed();
          text = input.value;
          render();
        },
      }),
    ),
    matrix,
    h('h3', { class: 'subhead' }, 'Robots in all ten colours'),
    colours,
  );
}
