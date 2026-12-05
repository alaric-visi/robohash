import { buildUrl } from '../api/url';
import { randomSeed } from '../api/seeds';
import { registerLoader } from '../loader';
import { app } from '../state';
import { h } from '../ui/dom';
import { fitText } from '../ui/fitText';

/** Vertical rules across the hero, echoing the style guide's irregular column lines (percent of width). */
const RULES = [48.5, 61, 83.5, 85.6, 86.9, 87.5];

export function hero(): HTMLElement {
  const loader = h('canvas', { class: 'hero__loader', 'aria-hidden': 'true' });
  registerLoader(loader);

  const square = h('span', { class: 'wordmark__square', 'aria-hidden': 'true' });
  const word = h('span', { class: 'wordmark__text' }, 'ROBOHASH');
  const wordmark = h('h1', { class: 'wordmark' }, square, word);

  // Crazy mode swaps the black square for a live robohash.
  const updateSquare = (crazy: boolean): void => {
    square.replaceChildren();
    if (!crazy) return;
    square.append(
      h('img', {
        src: buildUrl({ text: randomSeed(), set: 'any', bgset: 'any', size: 600 }),
        alt: '',
        decoding: 'async',
      }),
    );
  };
  app.subscribe((s, prev) => {
    if (s.crazy !== prev.crazy) updateSquare(s.crazy);
  });

  const section = h(
    'section',
    { class: 'hero', id: 'top', 'aria-labelledby': 'hero-title' },
    h(
      'div',
      { class: 'hero__field' },
      RULES.map((left) => h('span', { class: 'hero__rule', style: { left: `${left}%` }, 'aria-hidden': 'true' })),
      h('div', { class: 'hero__stage' }, loader),
      h(
        'p',
        { class: 'hero__intro' },
        'Robohash turns any text into a robot, monster, kitten, human or gorilla.',
        h('br'),
        'This site maps every character set, option and quirk of its free API.',
      ),
    ),
    h('p', { class: 'hero__caption', id: 'hero-title' }, 'Six character sets, one URL'),
    h('div', { class: 'wordmark__box' }, wordmark),
  );

  requestAnimationFrame(() => fitText(wordmark));
  return section;
}
