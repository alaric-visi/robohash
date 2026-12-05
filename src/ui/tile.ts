import { buildUrl, type RobohashRequest } from '../api/url';
import { registerLoader } from '../loader';
import { h } from './dom';

export interface TileOptions {
  readonly request: RobohashRequest;
  readonly alt: string;
  /** Main caption line, usually the seed text. */
  readonly title?: string;
  /** Secondary caption, e.g. "Monster / Scenes 1". */
  readonly meta?: string;
  /** CSS `sizes` hint so the browser picks a sensible resolution. */
  readonly sizes?: string;
  /** Rendered px sizes to offer in srcset. */
  readonly widths?: readonly number[];
  readonly onOpen?: (request: RobohashRequest) => void;
  readonly openLabel?: string;
  readonly tilt?: number;
}

const RETRY_DELAYS_MS = [1200, 4000];

/**
 * A robohash image that shows the block loader until it arrives, retries with
 * backoff (the service asks clients to back off), then offers a manual retry.
 */
export function tile(options: TileOptions): HTMLElement {
  const widths = options.widths ?? [150, 300, 600];
  let attempt = 0;
  let generation = 0;
  // Unknown query params are ignored by the server, so a retry marker forces a fresh request.
  const srcFor = (w: number): string => {
    const url = buildUrl({ ...options.request, size: w });
    return generation === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}retry=${generation}`;
  };
  const largest = widths[widths.length - 1] ?? 300;

  const loader = h('canvas', { class: 'tile__loader', 'aria-hidden': 'true' });
  const img = h('img', {
    class: 'tile__img',
    alt: options.alt,
    width: largest,
    height: largest,
    loading: 'lazy',
    decoding: 'async',
    sizes: options.sizes ?? '200px',
  });
  const status = h('p', { class: 'tile__error', hidden: true });

  const frame = h('div', { class: 'tile__frame' }, loader, img, status);
  const figure = h(
    'figure',
    { class: 'tile', dataset: { state: 'loading' }, style: options.tilt ? { '--tilt': `${options.tilt}deg` } : undefined },
    frame,
    options.title || options.meta
      ? h(
          'figcaption',
          { class: 'tile__caption' },
          options.title ? h('span', { class: 'tile__title' }, options.title) : null,
          options.meta ? h('span', { class: 'tile__meta' }, options.meta) : null,
        )
      : null,
  );

  if (options.onOpen) {
    const open = h('button', {
      type: 'button',
      class: 'tile__open',
      'aria-label': options.openLabel ?? `Open ${options.title ?? 'this image'} in the URL builder`,
      onclick: () => options.onOpen?.(options.request),
    });
    frame.append(open);
  }

  let unregister = registerLoader(loader);

  const load = (): void => {
    figure.dataset.state = 'loading';
    status.hidden = true;
    img.srcset = widths.map((w) => `${srcFor(w)} ${w}w`).join(', ');
    img.src = srcFor(300);
  };

  img.addEventListener('load', () => {
    figure.dataset.state = 'ready';
    unregister();
    unregister = () => {};
  });

  img.addEventListener('error', () => {
    const delay = RETRY_DELAYS_MS[attempt];
    attempt += 1;
    if (delay !== undefined) {
      setTimeout(() => {
        generation += 1;
        load();
      }, delay);
      return;
    }
    figure.dataset.state = 'error';
    unregister();
    unregister = () => {};
    status.hidden = false;
    status.replaceChildren(
      'Didn’t load.',
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--text',
          onclick: () => {
            attempt = 0;
            generation += 1;
            unregister = registerLoader(loader);
            load();
          },
        },
        'Try again',
      ),
    );
  });

  load();
  return figure;
}
