export const toBlob = (c, q, type = 'image/jpeg') => new Promise((r) => c.toBlob(r, type, q));

export function loadImg(url) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Cannot read image'));
    i.src = url;
  });
}

/** Canvas pre-filled with white (so transparent areas don't turn black in JPEG). */
export function whiteCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.floor(w));
  c.height = Math.max(1, Math.floor(h));
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

export function scaled(c, f) {
  const o = whiteCanvas(Math.round(c.width * f), Math.round(c.height * f));
  const x = o.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, o.width, o.height);
  return o;
}

export function rotated(c, deg) {
  if (!deg) return c;
  const sw = deg % 180 !== 0;
  const r = whiteCanvas(sw ? c.height : c.width, sw ? c.width : c.height);
  const x = r.getContext('2d');
  x.translate(r.width / 2, r.height / 2);
  x.rotate((deg * Math.PI) / 180);
  x.drawImage(c, -c.width / 2, -c.height / 2);
  return r;
}

export function cut(src, x, y, w, h) {
  const c = whiteCanvas(Math.round(w), Math.round(h));
  c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, c.width, c.height);
  return c;
}

/**
 * Fit an image under a byte limit: binary-search JPEG quality, and if quality
 * would get too low, shrink dimensions and search again.
 */
export async function fitImage(c, { type, maxWidth, limit }) {
  if (maxWidth > 0 && c.width > maxWidth) c = scaled(c, maxWidth / c.width);
  const ext = type === 'image/png' ? 'png' : 'jpg';
  if (!(limit > 0)) return { blob: await toBlob(c, 0.92, type), ext };

  let cur = c, best = null;
  for (let round = 0; round < 12; round++) {
    let lo = 0.1, hi = 0.95;
    const top = await toBlob(cur, hi);
    if (top.size <= limit) { best = top; break; }
    for (let k = 0; k < 7; k++) {
      const mid = (lo + hi) / 2, b = await toBlob(cur, mid);
      if (b.size <= limit) { best = b; lo = mid; } else hi = mid;
    }
    if (best && (lo >= 0.4 || cur.width < 300)) break;
    const low = await toBlob(cur, 0.1);
    cur = scaled(cur, Math.max(0.5, Math.min(0.9, Math.sqrt(limit / low.size) * 1.6)));
    if (cur.width < 40) break;
  }
  return { blob: best || (await toBlob(cur, 0.1)), ext: 'jpg' };
}
