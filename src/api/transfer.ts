/**
 * Download and clipboard helpers. robohash.org answers with
 * `Access-Control-Allow-Origin: *`, so images can be fetched as blobs.
 */

export class RobohashError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'RobohashError';
  }
}

export async function fetchBlob(url: string, signal?: AbortSignal): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(url, signal ? { signal } : {});
  } catch {
    throw new RobohashError('Couldn’t reach robohash.org. Check your connection and try again.');
  }
  if (response.status === 429) {
    throw new RobohashError('robohash.org is rate-limiting requests. Wait a few seconds and try again.', 429);
  }
  if (!response.ok) throw new RobohashError(`robohash.org answered ${response.status}.`, response.status);
  return response.blob();
}

export async function fetchText(url: string, signal?: AbortSignal): Promise<string> {
  return (await fetchBlob(url, signal)).text();
}

export async function downloadImage(url: string, filename: string): Promise<void> {
  const blob = await fetchBlob(url);
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

/** Copies a PNG to the clipboard. Browsers only accept image/png here. */
export async function copyImage(pngUrl: string): Promise<void> {
  if (!('ClipboardItem' in window) || !navigator.clipboard?.write) {
    throw new RobohashError('This browser can’t copy images. Use Download instead.');
  }
  // Passing a promise keeps Safari's user-gesture requirement satisfied.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': fetchBlob(pngUrl) })]);
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

/** A filesystem-safe name for a downloaded image. */
export function fileNameFor(text: string, extension: string): string {
  const base = text.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `robohash-${base || 'image'}.${extension}`;
}
