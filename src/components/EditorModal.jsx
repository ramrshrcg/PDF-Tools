import { useEffect, useRef, useState } from 'react';
import { pageToCanvas, canvasToEntry } from '../lib/sources.js';
import { cut } from '../lib/image.js';

/** [columns, rows] for a split setting. */
function splitGrid(parts, dir) {
  if (dir === 'v') return [parts, 1];
  if (dir === 'h') return [1, parts];
  return parts === 4 ? [2, 2] : parts === 3 ? [3, 1] : [2, 1];
}

/**
 * Crop / split a single page. Calls onApply(newPages, newSources) with pages
 * that replace the edited one.
 */
export default function EditorModal({ page, source, newId, onApply, onClose, onStatus }) {
  const baseRef = useRef(null);
  const ovRef = useRef(null);
  const full = useRef(null);       // full-resolution canvas
  const dragStart = useRef(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState('crop');
  const [crop, setCrop] = useState(null);
  const [keepOriginal, setKeepOriginal] = useState(false);
  const [parts, setParts] = useState(2);
  const [dir, setDir] = useState('v');
  const [scale, setScale] = useState(1); // display px per full-res px

  // Load the page at full resolution and draw a fitted preview.
  useEffect(() => {
    let alive = true;
    onStatus('Opening editor…');
    pageToCanvas(page, source).then((c) => {
      if (!alive) return;
      full.current = c;
      const s = Math.min(1, Math.min(860, innerWidth * 0.9) / c.width, (innerHeight * 0.62) / c.height);
      const b = baseRef.current, o = ovRef.current;
      b.width = o.width = Math.round(c.width * s);
      b.height = o.height = Math.round(c.height * s);
      b.getContext('2d').drawImage(c, 0, 0, b.width, b.height);
      setScale(s);
      setReady(true);
      onStatus('Ready.');
    });
    return () => { alive = false; };
  }, [page, source, onStatus]);

  // Draw crop box or split lines on the overlay.
  useEffect(() => {
    const ov = ovRef.current;
    if (!ready || !ov) return;
    const c = ov.getContext('2d');
    c.clearRect(0, 0, ov.width, ov.height);
    if (mode === 'crop' && crop) {
      c.fillStyle = 'rgba(0,0,0,.5)';
      c.fillRect(0, 0, ov.width, ov.height);
      c.clearRect(crop.x, crop.y, crop.w, crop.h);
      c.strokeStyle = '#e5322d'; c.lineWidth = 2; c.setLineDash([6, 4]);
      c.strokeRect(crop.x, crop.y, crop.w, crop.h);
    }
    if (mode === 'split') {
      const [cols, rows] = splitGrid(parts, dir);
      c.strokeStyle = '#e5322d'; c.lineWidth = 2; c.setLineDash([8, 5]);
      for (let i = 1; i < cols; i++) { const x = (ov.width * i) / cols; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ov.height); c.stroke(); }
      for (let i = 1; i < rows; i++) { const y = (ov.height * i) / rows; c.beginPath(); c.moveTo(0, y); c.lineTo(ov.width, y); c.stroke(); }
      c.setLineDash([]); c.fillStyle = '#e5322d'; c.font = 'bold 20px system-ui';
      let k = 1;
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) c.fillText(k++, (ov.width * (q + 0.5)) / cols - 6, (ov.height * (r + 0.5)) / rows + 7);
    }
  }, [ready, mode, crop, parts, dir]);

  const pos = (e) => {
    const ov = ovRef.current, r = ov.getBoundingClientRect(), k = ov.width / r.width;
    return {
      x: Math.max(0, Math.min(ov.width, (e.clientX - r.left) * k)),
      y: Math.max(0, Math.min(ov.height, (e.clientY - r.top) * k)),
    };
  };

  const apply = async () => {
    const c = full.current, png = source.type === 'image/png';
    const entries = [];
    if (mode === 'crop') {
      if (!crop) return alert('Drag on the image to choose the crop area.');
      const k = 1 / scale;
      entries.push(await canvasToEntry(cut(c, crop.x * k, crop.y * k, crop.w * k, crop.h * k), page.label + ' (cropped)', png, newId));
    } else {
      const [cols, rows] = splitGrid(parts, dir), W = c.width / cols, H = c.height / rows;
      let k = 1;
      for (let r = 0; r < rows; r++)
        for (let q = 0; q < cols; q++)
          entries.push(await canvasToEntry(cut(c, q * W, r * H, W, H), `${page.label} (part ${k++})`, png, newId));
    }
    const newPages = entries.map((e) => e.page);
    if (mode === 'crop' && keepOriginal) newPages.unshift(page);
    onApply(newPages, entries.map((e) => e.source), mode === 'crop' ? '✅ Cropped.' : `✅ Split into ${newPages.length} pages.`);
  };

  return (
    <div id="modal" className="open">
      <div className="mbox">
        <div className="mtabs">
          <button className={'btn' + (mode === 'crop' ? ' active' : '')} onClick={() => setMode('crop')}>✂ Crop</button>
          <button className={'btn' + (mode === 'split' ? ' active' : '')} onClick={() => setMode('split')}>▥ Split</button>
          <span style={{ flex: 1 }} />
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn green" onClick={apply} disabled={!ready}>Apply</button>
        </div>

        {mode === 'crop' ? (
          <div className="mrow">
            Drag on the image to select the area to keep.
            <button className="btn" onClick={() => setCrop(null)}>Reset</button>
            <label><input type="checkbox" checked={keepOriginal} onChange={(e) => setKeepOriginal(e.target.checked)} /> Keep original page too</label>
          </div>
        ) : (
          <div className="mrow">
            Split into
            <select value={parts} onChange={(e) => setParts(+e.target.value)}><option>2</option><option>3</option><option>4</option></select>
            parts
            <select value={dir} onChange={(e) => setDir(e.target.value)}>
              <option value="v">side by side (vertical cuts)</option>
              <option value="h">top to bottom (horizontal cuts)</option>
              <option value="g">grid (both)</option>
            </select>
          </div>
        )}

        <div id="stage">
          <canvas ref={baseRef} />
          <canvas
            ref={ovRef}
            id="ov"
            style={{ cursor: mode === 'crop' ? 'crosshair' : 'default' }}
            onPointerDown={(e) => { if (mode !== 'crop') return; e.currentTarget.setPointerCapture(e.pointerId); dragStart.current = pos(e); setCrop(null); }}
            onPointerMove={(e) => {
              const s = dragStart.current;
              if (!s) return;
              const q = pos(e);
              setCrop({ x: Math.min(s.x, q.x), y: Math.min(s.y, q.y), w: Math.abs(q.x - s.x), h: Math.abs(q.y - s.y) });
            }}
            onPointerUp={() => { dragStart.current = null; setCrop((c) => (c && (c.w < 5 || c.h < 5) ? null : c)); }}
          />
        </div>
        <div className="hint">Works on image pages and PDF pages (a PDF page becomes an image after editing).</div>
      </div>
    </div>
  );
}
