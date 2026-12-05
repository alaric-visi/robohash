import { h, nextId } from './dom';

/**
 * Pill controls from the GRIDS style guide. They are real radio and checkbox
 * inputs underneath, so keyboard and screen-reader behaviour comes for free.
 */

export interface Option<V extends string> {
  readonly value: V;
  readonly label: string;
  /** Optional colour swatch shown before the label. */
  readonly swatch?: string;
  readonly title?: string;
}

export interface PillGroup<V extends string> {
  readonly el: HTMLFieldSetElement;
  value(): V;
  set(value: V): void;
  setDisabled(disabled: boolean): void;
}

export function pillGroup<V extends string>(config: {
  legend: string;
  options: readonly Option<V>[];
  value: V;
  onChange: (value: V) => void;
  compact?: boolean;
  hideLegend?: boolean;
}): PillGroup<V> {
  const name = nextId('pill');
  let current = config.value;
  const inputs = new Map<V, HTMLInputElement>();

  const el = h(
    'fieldset',
    { class: `pills${config.compact ? ' pills--compact' : ''}` },
    h('legend', { class: config.hideLegend ? 'visually-hidden' : 'pills__legend' }, config.legend),
    h(
      'div',
      { class: 'pills__row' },
      config.options.map((opt) => {
        const input = h('input', {
          type: 'radio',
          name,
          value: opt.value,
          checked: opt.value === current,
          class: 'visually-hidden',
          onchange: () => {
            current = opt.value;
            config.onChange(opt.value);
          },
        });
        inputs.set(opt.value, input);
        return h(
          'label',
          { class: 'pill', title: opt.title },
          input,
          opt.swatch ? h('span', { class: 'pill__swatch', style: { '--swatch': opt.swatch }, 'aria-hidden': 'true' }) : null,
          h('span', {}, opt.label),
        );
      }),
    ),
  );

  return {
    el,
    value: () => current,
    set(value) {
      current = value;
      const input = inputs.get(value);
      if (input) input.checked = true;
    },
    setDisabled(disabled) {
      el.disabled = disabled;
    },
  };
}

export interface CheckGroup<V extends string> {
  readonly el: HTMLFieldSetElement;
  values(): V[];
  set(values: readonly V[]): void;
}

export function checkGroup<V extends string>(config: {
  legend: string;
  options: readonly Option<V>[];
  values: readonly V[];
  onChange: (values: V[]) => void;
}): CheckGroup<V> {
  const inputs = new Map<V, HTMLInputElement>();
  const read = (): V[] => config.options.filter((o) => inputs.get(o.value)?.checked).map((o) => o.value);

  const el = h(
    'fieldset',
    { class: 'pills' },
    h('legend', { class: 'pills__legend' }, config.legend),
    h(
      'div',
      { class: 'pills__row' },
      config.options.map((opt) => {
        const input = h('input', {
          type: 'checkbox',
          value: opt.value,
          checked: config.values.includes(opt.value),
          class: 'visually-hidden',
          onchange: () => config.onChange(read()),
        });
        inputs.set(opt.value, input);
        return h('label', { class: 'pill pill--check' }, input, h('span', {}, opt.label));
      }),
    ),
  );

  return {
    el,
    values: read,
    set(values) {
      for (const [v, input] of inputs) input.checked = values.includes(v);
    },
  };
}

/** The "Grid: On / Off" switch from the style guide's header. */
export function onOffToggle(config: { label: string; value: boolean; onChange: (on: boolean) => void }): PillGroup<'on' | 'off'> {
  const group = pillGroup<'on' | 'off'>({
    legend: config.label,
    options: [
      { value: 'on', label: 'On' },
      { value: 'off', label: 'Off' },
    ],
    value: config.value ? 'on' : 'off',
    onChange: (v) => config.onChange(v === 'on'),
    compact: true,
    hideLegend: true,
  });
  // Legends don't lay out inline reliably, so show a plain label and keep the legend for screen readers.
  group.el.classList.add('pills--inline');
  group.el.prepend(h('span', { class: 'pills__inline-label', 'aria-hidden': 'true' }, config.label));
  return group;
}

export function button(config: {
  label: string;
  onClick: (event: MouseEvent) => void;
  variant?: 'solid' | 'outline' | 'text';
  title?: string;
  type?: 'button' | 'submit';
}): HTMLButtonElement {
  return h(
    'button',
    {
      type: config.type ?? 'button',
      class: `btn btn--${config.variant ?? 'outline'}`,
      title: config.title,
      onclick: config.onClick,
    },
    config.label,
  );
}
