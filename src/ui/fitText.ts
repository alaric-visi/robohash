/**
 * Scales an element's font-size so its text exactly fills its container's
 * width, like the giant "GRIDS" wordmark in the style guide.
 */
export function fitText(el: HTMLElement, options: { max?: number } = {}): () => void {
  const container = el.parentElement;
  if (!container) return () => {};

  const fit = (): void => {
    el.style.fontSize = '100px';
    const natural = el.scrollWidth;
    const available = container.clientWidth;
    if (natural === 0 || available === 0) return;
    const size = Math.min(options.max ?? Infinity, (100 * available) / natural);
    el.style.fontSize = `${size.toFixed(2)}px`;
  };

  const observer = new ResizeObserver(fit);
  observer.observe(container);
  void document.fonts?.ready.then(fit);
  fit();
  return () => observer.disconnect();
}
