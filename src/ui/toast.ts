import { h } from './dom';

let region: HTMLElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** A single polite status message, pinned bottom-left. */
export function toast(message: string, tone: 'ok' | 'error' = 'ok'): void {
  region ??= document.body.appendChild(h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }));
  region.textContent = message;
  region.dataset.tone = tone;
  region.dataset.visible = 'true';
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (region) region.dataset.visible = 'false';
  }, 2600);
}

/** Run an async action and report its outcome in the toast. */
export async function withToast(action: () => Promise<void>, success: string): Promise<void> {
  try {
    await action();
    toast(success);
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Something went wrong.', 'error');
  }
}
