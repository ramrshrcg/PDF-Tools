import { PDFDocument, degrees } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import { openPdf, renderPage } from './pdf.js';
import { toBlob, fitImage } from './image.js';

const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] };

/** Assemble the workspace pages into one PDF (original PDF pages are copied losslessly). */
export async function buildPdf(pages, sources, imgSize, onProgress) {
  const out = await PDFDocument.create();
  const loaded = {}, embedded = {};
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], s = sources.get(p.src);
    onProgress?.(`Building page ${i + 1}/${pages.length}…`, Math.round((i / pages.length) * 60));
    let page;
    if (s.kind === 'pdf') {
      loaded[p.src] ??= await PDFDocument.load(s.bytes, { ignoreEncryption: true });
      [page] = await out.copyPages(loaded[p.src], [p.index]);
      out.addPage(page);
    } else {
      embedded[p.src] ??= s.type === 'image/png' ? await out.embedPng(s.bytes) : await out.embedJpg(s.bytes);
      const emb = embedded[p.src];
      let [pw, ph] = imgSize === 'fit' ? [emb.width, emb.height] : PAGE_SIZES[imgSize];
      if (imgSize !== 'fit' && emb.width > emb.height) [pw, ph] = [ph, pw];
      const sc = Math.min(pw / emb.width, ph / emb.height), w = emb.width * sc, h = emb.height * sc;
      page = out.addPage([pw, ph]);
      page.drawImage(emb, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    }
    if (p.rot) page.setRotation(degrees((page.getRotation().angle + p.rot) % 360));
  }
  return out.save();
}

/**
 * Compress PDF bytes under `target` bytes: for each DPI step, binary-search
 * JPEG quality; stop at the first resolution with acceptable quality.
 */
export async function compressPdf(bytes, target, onProgress) {
  const pdf = await openPdf(bytes);
  const budget = target - (3000 + pdf.numPages * 600);
  const scales = [2.5, 2, 1.5, 1.25, 1, 0.8, 0.6, 0.45, 0.3, 0.2];
  const encodeAll = async (arr, q) => {
    const blobs = []; let total = 0;
    for (const p of arr) { const b = await toBlob(p.canvas, q); blobs.push(b); total += b.size; }
    return { blobs, total };
  };
  let best = null;
  for (let si = 0; si < scales.length; si++) {
    const s = scales[si];
    onProgress?.(`Compressing: trying ${Math.round(s * 72)} DPI…`, 60 + si * 3);
    const arr = [];
    for (let i = 1; i <= pdf.numPages; i++) arr.push(await renderPage(pdf, i, s));
    let lo = 0.05, hi = 0.92, found = null;
    const top = await encodeAll(arr, hi);
    if (top.total <= budget) found = { q: hi, enc: top };
    else for (let k = 0; k < 7; k++) {
      const mid = (lo + hi) / 2, e = await encodeAll(arr, mid);
      if (e.total <= budget) { found = { q: mid, enc: e }; lo = mid; } else hi = mid;
    }
    if (found) { best = { arr, scale: s, ...found }; if (found.q >= 0.45 || (found.q >= 0.3 && s <= 1)) break; }
  }
  if (!best) return null;
  let doc = null;
  for (let i = 0; i < best.arr.length; i++) {
    const { w, h } = best.arr[i], o = w > h ? 'l' : 'p';
    if (!doc) doc = new jsPDF({ orientation: o, unit: 'pt', format: [w, h], compress: true });
    else doc.addPage([w, h], o);
    doc.addImage(new Uint8Array(await best.enc.blobs[i].arrayBuffer()), 'JPEG', 0, 0, w, h, undefined, 'NONE');
  }
  return { blob: doc.output('blob'), dpi: Math.round(best.scale * 72), quality: Math.round(best.q * 100) };
}

/** Render every page to an image, applying optional size/width limits. */
export async function pdfToImages(bytes, { type, scale, maxWidth, limit }, onProgress) {
  const pdf = await openPdf(bytes);
  const out = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(`Rendering image ${i}/${pdf.numPages}…`, 60 + Math.round((i / pdf.numPages) * 40));
    const { canvas } = await renderPage(pdf, i, scale);
    out.push(await fitImage(canvas, { type, maxWidth, limit }));
  }
  return out;
}
