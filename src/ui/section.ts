import { h, type Children } from './dom';

/** A page section: a ruled header row (title left, intro right) above its content. */
export function section(config: { id: string; title: string; intro?: Children; actions?: Children }, ...content: Children[]): HTMLElement {
  const titleId = `${config.id}-title`;
  return h(
    'section',
    { class: 'block', id: config.id, 'aria-labelledby': titleId },
    h(
      'div',
      { class: 'block__head' },
      h('h2', { class: 'block__title', id: titleId }, config.title),
      config.intro ? h('div', { class: 'block__intro' }, config.intro) : null,
      config.actions ? h('div', { class: 'block__actions' }, config.actions) : null,
    ),
    h('div', { class: 'block__body' }, content),
  );
}
