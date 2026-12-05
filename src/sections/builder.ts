import {
  CHARACTER_SETS,
  ROBOHASH_ORIGIN,
  COLORS,
  DEFAULT_SIZE,
  FORMATS,
  FORMAT_INFO,
  MAX_SIZE,
  type Background,
  type Color,
  type Format,
  type SetId,
} from '../api/catalog';
import { randomSeed } from '../api/seeds';
import { copyImage, copyText, downloadImage, fetchText, fileNameFor } from '../api/transfer';
import {
  buildUrl,
  explain,
  hasLeadingPathOptions,
  normaliseSize,
  parseUrl,
  type GravatarMode,
  type ParamStyle,
  type RobohashRequest,
  type SetChoice,
} from '../api/url';
import { registerLoader } from '../loader';
import { button, checkGroup, pillGroup } from '../ui/controls';
import { debounce, h, scrollToSection } from '../ui/dom';
import { altText, COLOR_SWATCH } from '../ui/format';
import { section } from '../ui/section';
import { toast, withToast } from '../ui/toast';

interface BuilderState {
  text: string;
  set: SetChoice;
  sets: SetId[];
  color: 'auto' | Color;
  bgset: 'none' | Background | 'any';
  width: number;
  height: number;
  format: Format;
  hashExtension: boolean;
  gravatar: 'off' | GravatarMode;
  style: ParamStyle;
}

const SIZE_PRESETS = ['64', '150', '300', '600', '1024', 'custom'] as const;
type SizePreset = (typeof SIZE_PRESETS)[number];
const PREVIEW_MAX = 800;

function toRequest(s: BuilderState): RobohashRequest {
  return {
    text: s.text,
    set: s.set,
    ...(s.sets.length ? { sets: s.sets } : {}),
    ...(s.color !== 'auto' ? { color: s.color } : {}),
    ...(s.bgset !== 'none' ? { bgset: s.bgset } : {}),
    size: { width: s.width, height: s.height },
    format: s.format,
    ...(s.hashExtension ? { ignoreext: false } : {}),
    ...(s.gravatar !== 'off' ? { gravatar: s.gravatar } : {}),
    style: s.style,
  };
}

function fromRequest(req: RobohashRequest): BuilderState {
  const size = normaliseSize(req.size) ?? { width: DEFAULT_SIZE, height: DEFAULT_SIZE };
  return {
    text: req.text,
    set: req.set ?? 'set1',
    sets: [...(req.sets ?? [])],
    color: req.color ?? 'auto',
    bgset: req.bgset ?? 'none',
    width: size.width,
    height: size.height,
    format: req.format ?? 'png',
    hashExtension: req.ignoreext === false,
    gravatar: req.gravatar ?? 'off',
    style: req.style ?? 'query',
  };
}

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface Builder {
  readonly el: HTMLElement;
  /** Load a request (e.g. from a tile) and scroll the builder into view. */
  open(req: RobohashRequest): void;
}

export function builder(): Builder {
  let state: BuilderState = fromRequest({ text: 'robohash-explorer', set: 'set1' });
  let previewToken = 0;

  // ---------- Preview ----------
  const previewLoader = h('canvas', { class: 'tile__loader', 'aria-hidden': 'true' });
  const previewImg = h('img', { class: 'tile__img', alt: '', decoding: 'async' });
  const previewNote = h('p', { class: 'preview__note' });
  const previewFrame = h('div', { class: 'preview__frame tile', dataset: { state: 'loading' } }, h('div', { class: 'tile__frame' }, previewLoader, previewImg));
  let stopLoader: () => void = () => {};

  previewImg.addEventListener('load', () => {
    previewFrame.dataset.state = 'ready';
    stopLoader();
  });
  previewImg.addEventListener('error', () => {
    previewFrame.dataset.state = 'error';
    stopLoader();
    previewNote.textContent = 'The preview didn’t load. robohash.org may be busy; change any option to try again.';
  });

  // ---------- Outputs ----------
  const urlOut = h('code', { class: 'output__code' });
  const htmlOut = h('code', { class: 'output__code' });
  const mdOut = h('code', { class: 'output__code' });
  const notes = h('ul', { class: 'notes' });
  const openLink = h('a', { class: 'btn btn--outline', target: '_blank', rel: 'noopener' }, 'Open in new tab');

  const output = (label: string, code: HTMLElement, copyLabel: string): HTMLElement =>
    h(
      'div',
      { class: 'output' },
      h('p', { class: 'output__label' }, label),
      h('pre', { class: 'output__pre' }, code),
      button({
        label: copyLabel,
        variant: 'text',
        onClick: () => void withToast(() => copyText(code.textContent ?? ''), `${label} copied`),
      }),
    );

  // ---------- Controls ----------
  const textInput = h('input', {
    type: 'text',
    id: 'builder-text',
    class: 'field__input field__input--large',
    autocomplete: 'off',
    spellcheck: false,
    oninput: debounce(() => update({ text: textInput.value }), 300),
  });

  const setPills = pillGroup<SetChoice>({
    legend: 'Set',
    options: [...CHARACTER_SETS.map((s) => ({ value: s.id, label: s.name, title: s.id })), { value: 'any' as const, label: 'Any' }],
    value: state.set,
    onChange: (set) => update({ set }),
  });

  const multiSets = checkGroup<SetId>({
    legend: 'Or let the hash choose between sets (sets=)',
    options: CHARACTER_SETS.map((s) => ({ value: s.id, label: s.name })),
    values: state.sets,
    onChange: (sets) => update({ sets }),
  });

  const colorPills = pillGroup<'auto' | Color>({
    legend: 'Colour (forces Robots)',
    options: [{ value: 'auto', label: 'From hash' }, ...COLORS.map((c) => ({ value: c, label: c[0]!.toUpperCase() + c.slice(1), swatch: COLOR_SWATCH[c] }))],
    value: state.color,
    onChange: (color) => update({ color }),
    compact: true,
  });

  const bgPills = pillGroup<BuilderState['bgset']>({
    legend: 'Background',
    options: [
      { value: 'none', label: 'None' },
      { value: 'bg1', label: 'Scenes 1' },
      { value: 'bg2', label: 'Scenes 2' },
      { value: 'any', label: 'Any' },
    ],
    value: state.bgset,
    onChange: (bgset) => update({ bgset }),
  });

  const widthInput = h('input', { type: 'number', min: 1, max: MAX_SIZE, id: 'builder-w', class: 'field__input field__input--num' });
  const heightInput = h('input', { type: 'number', min: 1, max: MAX_SIZE, id: 'builder-h', class: 'field__input field__input--num' });
  const customSize = h(
    'div',
    { class: 'size-custom' },
    h('label', { for: 'builder-w', class: 'field__label' }, 'Width'),
    widthInput,
    h('label', { for: 'builder-h', class: 'field__label' }, 'Height'),
    heightInput,
    h('span', { class: 'field__hint' }, `1–${MAX_SIZE} px`),
  );
  const readCustom = debounce(() => {
    const size = normaliseSize({ width: Number(widthInput.value), height: Number(heightInput.value) });
    if (size) update(size);
  }, 400);
  widthInput.addEventListener('input', readCustom);
  heightInput.addEventListener('input', readCustom);

  const sizePills = pillGroup<SizePreset>({
    legend: 'Size',
    options: SIZE_PRESETS.map((p) => ({ value: p, label: p === 'custom' ? 'Custom' : `${p}` })),
    value: '300',
    onChange: (p) => {
      if (p === 'custom') {
        customSize.hidden = false;
        widthInput.focus();
        return;
      }
      update({ width: Number(p), height: Number(p) });
    },
    compact: true,
  });

  const formatPills = pillGroup<Format>({
    legend: 'Format',
    options: FORMATS.map((f) => ({ value: f, label: FORMAT_INFO[f].label, title: FORMAT_INFO[f].note })),
    value: state.format,
    onChange: (format) => update({ format }),
    compact: true,
  });
  const formatNote = h('p', { class: 'field__hint' });

  const extCheck = h('input', {
    type: 'checkbox',
    id: 'builder-ext',
    onchange: () => update({ hashExtension: extCheck.checked }),
  });

  const gravatarPills = pillGroup<BuilderState['gravatar']>({
    legend: 'Gravatar',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'yes', label: 'Text is an email' },
      { value: 'hashed', label: 'Text is an MD5 hash' },
    ],
    value: state.gravatar,
    onChange: (gravatar) => update({ gravatar }),
    compact: true,
  });

  const stylePills = pillGroup<ParamStyle>({
    legend: 'Option style',
    options: [
      { value: 'query', label: 'Query string' },
      { value: 'path', label: 'Path segments' },
    ],
    value: state.style,
    onChange: (style) => update({ style }),
    compact: true,
  });

  const pasteInput = h('input', {
    type: 'url',
    id: 'builder-paste',
    class: 'field__input',
    placeholder: 'https://robohash.org/…',
    autocomplete: 'off',
  });
  const pasteForm = h(
    'form',
    {
      class: 'field field--inline',
      onsubmit: (e: Event) => {
        e.preventDefault();
        const value = pasteInput.value.trim();
        if (!value) return;
        try {
          const url = new URL(value, ROBOHASH_ORIGIN);
          const allowed = url.hostname === new URL(ROBOHASH_ORIGIN).hostname || /(^|\.)robohash\.org$/.test(url.hostname);
          if (!allowed) throw new Error('not robohash');
          load(fromRequest(parseUrl(value)));
          pasteInput.value = '';
          toast(
            hasLeadingPathOptions(value)
              ? 'Loaded. That URL had options before the text, which changes the hash. The rebuilt URL puts them after, so the image may differ.'
              : 'URL loaded',
          );
        } catch {
          toast('That doesn’t look like a robohash.org URL.', 'error');
        }
      },
    },
    h('label', { for: 'builder-paste', class: 'field__label' }, 'Paste a URL to load it'),
    pasteInput,
    button({ label: 'Load', type: 'submit', onClick: () => {} }),
  );

  // ---------- Sync ----------
  function syncControls(): void {
    textInput.value = state.text;
    setPills.set(state.set);
    multiSets.set(state.sets);
    colorPills.set(state.color);
    bgPills.set(state.bgset);
    const preset = state.width === state.height && (SIZE_PRESETS as readonly string[]).includes(String(state.width)) ? (String(state.width) as SizePreset) : 'custom';
    sizePills.set(preset);
    customSize.hidden = preset !== 'custom';
    widthInput.value = String(state.width);
    heightInput.value = String(state.height);
    formatPills.set(state.format);
    extCheck.checked = state.hashExtension;
    gravatarPills.set(state.gravatar);
    stylePills.set(state.style);
  }

  function renderOutputs(): void {
    const req = toRequest(state);
    const url = buildUrl(req);
    urlOut.textContent = url;
    htmlOut.textContent = `<img src="${escapeHtml(url)}" width="${state.width}" height="${state.height}" alt="${escapeHtml(altText(req))}">`;
    mdOut.textContent = `![${state.text.replace(/[[\]]/g, '')}](${url})`;
    openLink.setAttribute('href', url);
    formatNote.textContent = FORMAT_INFO[state.format].note;

    const items = explain(req);
    notes.replaceChildren(
      ...(items.length
        ? items.map((n) => h('li', { class: `notes__item notes__item--${n.tone}` }, n.text))
        : [h('li', { class: 'notes__item' }, 'Nothing unusual: the server will do exactly what the URL says.')]),
    );
  }

  async function renderPreview(): Promise<void> {
    const token = ++previewToken;
    const req = toRequest(state);
    const scale = Math.min(1, PREVIEW_MAX / Math.max(state.width, state.height));
    const previewSize = { width: Math.max(1, Math.round(state.width * scale)), height: Math.max(1, Math.round(state.height * scale)) };
    const info = FORMAT_INFO[state.format];

    previewFrame.dataset.state = 'loading';
    previewFrame.style.setProperty('--ratio', `${state.width} / ${state.height}`);
    stopLoader();
    stopLoader = registerLoader(previewLoader);
    previewImg.alt = altText(req);
    previewNote.textContent = scale < 1 ? `Preview scaled to ${previewSize.width}×${previewSize.height}. The URL returns ${state.width}×${state.height}.` : '';

    if (state.format === 'datauri') {
      try {
        const dataUri = await fetchText(buildUrl({ ...req, size: previewSize }));
        if (token !== previewToken) return;
        previewImg.src = dataUri.trim();
        previewNote.textContent = `The response is ${dataUri.length.toLocaleString('en-GB')} characters of text, shown here as an image.`;
      } catch (error) {
        if (token !== previewToken) return;
        previewFrame.dataset.state = 'error';
        stopLoader();
        previewNote.textContent = error instanceof Error ? error.message : 'Preview failed.';
      }
      return;
    }

    const previewReq: RobohashRequest = info.displayable ? { ...req, size: previewSize } : { ...req, size: previewSize, format: 'png' };
    if (!info.displayable) previewNote.textContent = `${info.label} can’t be shown in a browser, so this is the PNG version.`;
    previewImg.src = buildUrl(previewReq);
  }

  function update(patch: Partial<BuilderState>): void {
    state = { ...state, ...patch };
    if (patch.text !== undefined && patch.text.trim() === '') state.text = 'robohash';
    renderOutputs();
    void renderPreview();
  }

  function load(next: BuilderState): void {
    state = next;
    syncControls();
    renderOutputs();
    void renderPreview();
  }

  const pngUrl = (): string => buildUrl({ ...toRequest(state), format: 'png', style: 'query' });
  const actions = h(
    'div',
    { class: 'actions' },
    button({ label: 'Copy URL', variant: 'solid', onClick: () => void withToast(() => copyText(urlOut.textContent ?? ''), 'URL copied') }),
    button({ label: 'Copy image', onClick: () => void withToast(() => copyImage(pngUrl()), 'Image copied') }),
    button({
      label: 'Download',
      onClick: () =>
        void withToast(
          () => downloadImage(buildUrl(toRequest(state)), fileNameFor(state.text, state.format === 'datauri' ? 'txt' : state.format)),
          'Download started',
        ),
    }),
    openLink,
  );

  const el = section(
    {
      id: 'builder',
      title: 'Builder',
      intro: 'Every option the API accepts, with a live preview and the exact URL. The notes explain anything the server will do that the URL doesn’t make obvious.',
    },
    h(
      'div',
      { class: 'builder' },
      h('div', { class: 'builder__preview' }, previewFrame, previewNote, actions, h('div', { class: 'builder__notes' }, h('h3', { class: 'subhead' }, 'What the server will do'), notes)),
      h(
        'div',
        { class: 'builder__controls' },
        h(
          'div',
          { class: 'field field--inline' },
          h('label', { for: 'builder-text', class: 'field__label' }, 'Text to hash'),
          textInput,
          button({ label: 'Random text', variant: 'text', onClick: () => load({ ...state, text: randomSeed() }) }),
        ),
        setPills.el,
        multiSets.el,
        colorPills.el,
        bgPills.el,
        h('div', { class: 'stack' }, sizePills.el, customSize),
        h('div', { class: 'stack' }, formatPills.el, formatNote),
        h(
          'div',
          { class: 'check' },
          extCheck,
          h('label', { for: 'builder-ext' }, 'Include the extension in the hash (ignoreext=false)'),
        ),
        gravatarPills.el,
        stylePills.el,
        pasteForm,
      ),
    ),
    h('div', { class: 'outputs' }, output('URL', urlOut, 'Copy URL'), output('HTML', htmlOut, 'Copy HTML'), output('Markdown', mdOut, 'Copy Markdown')),
  );

  load(state);

  return {
    el,
    open(req) {
      load(fromRequest({ ...req, size: req.size ?? DEFAULT_SIZE }));
      scrollToSection(el);
    },
  };
}
