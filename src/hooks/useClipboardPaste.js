import { useEffect } from 'react';
import { stamp } from '../lib/format.js';

let pasteCount = 0;

/** Give pasted images a readable unique name (browsers call them all "image.png"). */
export function namePasted(blob) {
  const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
  return new File([blob], `pasted-${stamp()}-${++pasteCount}.${ext}`, { type: blob.type });
}

/** Listen for ⌘V / Ctrl+V anywhere on the page and hand pasted images/PDFs to onFiles. */
export function useClipboardPaste(onFiles, { enabled, onEmpty }) {
  useEffect(() => {
    if (!enabled) return;
    const handler = (e) => {
      const inField = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
      if (inField && !e.clipboardData.files.length) return;
      const files = [...e.clipboardData.items]
        .filter((i) => i.kind === 'file')
        .map((i) => i.getAsFile())
        .filter((f) => f && (f.type.startsWith('image/') || f.type === 'application/pdf'));
      if (!files.length) return onEmpty?.();
      e.preventDefault();
      onFiles(files.map((f) => (f.type.startsWith('image/') && /^image\.\w+$/i.test(f.name) ? namePasted(f) : f)));
    };
    document.addEventListener('paste', handler);
    return () => document.removeEventListener('paste', handler);
  }, [onFiles, enabled, onEmpty]);
}

/** Read images through the async Clipboard API (used by the "Paste image" button). */
export async function readClipboardImages() {
  const items = await navigator.clipboard.read();
  const files = [];
  for (const it of items) {
    const t = it.types.find((t) => t.startsWith('image/'));
    if (t) files.push(namePasted(await it.getType(t)));
  }
  return files;
}
