import { openPdf, renderPage } from './pdf.js';
import { loadImg, toBlob, whiteCanvas, rotated } from './image.js';

/**
 * Workspace model
 *  source: { kind:'pdf', bytes, name } | { kind:'img', bytes, type, name }
 *  page:   { id, src, index, rot, thumb, label }
 */

/** Read a File into sources + pages. newId() returns unique ids. */
export async function readFile(file, newId, onStatus) {
  if (file.type === 'application/pdf') {
    onStatus?.(`Reading ${file.name}…`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const srcId = newId();
    const pdf = await openPdf(bytes);
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      onStatus?.(`Loading ${file.name} — page ${i}/${pdf.numPages}`);
      const { canvas } = await renderPage(pdf, i, (v) => 220 / Math.max(v.width, v.height));
      pages.push({ id: newId(), src: srcId, index: i - 1, rot: 0, thumb: canvas.toDataURL('image/jpeg', 0.7), label: `${file.name} · p${i}` });
    }
    return { sources: [[srcId, { kind: 'pdf', bytes, name: file.name }]], pages };
  }
  if (file.type.startsWith('image/')) {
    onStatus?.(`Converting image ${file.name} to page…`);
    const url = URL.createObjectURL(file);
    const im = await loadImg(url);
    let bytes, type = file.type;
    if (type !== 'image/jpeg' && type !== 'image/png') {
      // pdf-lib only embeds JPEG/PNG — convert WEBP/GIF/etc.
      const c = whiteCanvas(im.naturalWidth, im.naturalHeight);
      c.getContext('2d').drawImage(im, 0, 0);
      bytes = new Uint8Array(await (await toBlob(c, 0.92)).arrayBuffer());
      type = 'image/jpeg';
    } else bytes = new Uint8Array(await file.arrayBuffer());
    const srcId = newId();
    return {
      sources: [[srcId, { kind: 'img', bytes, type, name: file.name }]],
      pages: [{ id: newId(), src: srcId, index: 0, rot: 0, thumb: url, label: file.name }],
    };
  }
  throw new Error('Unsupported file type');
}

/** Full-resolution canvas of a page (rotation applied). */
export async function pageToCanvas(page, source) {
  let c;
  if (source.kind === 'img') {
    const im = await loadImg(URL.createObjectURL(new Blob([source.bytes], { type: source.type })));
    c = whiteCanvas(im.naturalWidth, im.naturalHeight);
    c.getContext('2d').drawImage(im, 0, 0);
  } else {
    const pdf = await openPdf(source.bytes);
    ({ canvas: c } = await renderPage(pdf, page.index + 1, 2.5));
  }
  return rotated(c, page.rot);
}

/** Turn a canvas into a new image source + page. */
export async function canvasToEntry(c, label, png, newId) {
  const type = png ? 'image/png' : 'image/jpeg';
  const blob = await toBlob(c, 0.92, type);
  const srcId = newId();
  return {
    source: [srcId, { kind: 'img', bytes: new Uint8Array(await blob.arrayBuffer()), type, name: label }],
    page: { id: newId(), src: srcId, index: 0, rot: 0, thumb: URL.createObjectURL(blob), label },
  };
}
