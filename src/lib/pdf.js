import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import { whiteCanvas } from './image.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

/** Open a PDF for rendering. Copies the bytes because pdf.js takes ownership of the buffer. */
export const openPdf = (bytes) => pdfjsLib.getDocument({ data: bytes.slice() }).promise;

/** Render page n (1-based). scale may be a number or a fn(viewportAtScale1) => number. */
export async function renderPage(pdf, n, scale) {
  const page = await pdf.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: typeof scale === 'function' ? scale(base) : scale });
  const canvas = whiteCanvas(vp.width, vp.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  return { canvas, w: base.width, h: base.height };
}
