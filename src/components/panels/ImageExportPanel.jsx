import { useState } from 'react';
import { pdfToImages } from '../../lib/exporters.js';

export default function ImageExportPanel({ disabled, build, run, outName }) {
  const [type, setType] = useState('image/jpeg');
  const [scale, setScale] = useState(2);
  const [limit, setLimit] = useState('');
  const [unit, setUnit] = useState(1024);
  const [maxWidth, setMaxWidth] = useState('');

  const exportImages = () => run(async (report, addResult) => {
    const bytes = await build(report);
    const imgs = await pdfToImages(bytes, { type, scale, maxWidth: +maxWidth, limit: (+limit) * unit }, report);
    imgs.forEach(({ blob, ext }, i) => addResult(blob, `${outName}-page${i + 1}.${ext}`, `Page ${i + 1}`));
    report(`✅ ${imgs.length} images ready — click to download each.`, 100);
  });

  return (
    <div className="panel">
      <h3>3. Convert to images</h3>
      <div className="inline">
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="image/jpeg">JPG</option><option value="image/png">PNG</option>
        </select>
        <select value={scale} onChange={(e) => setScale(+e.target.value)}>
          <option value={1.5}>108 DPI</option><option value={2}>144 DPI</option><option value={3}>216 DPI</option>
        </select>
      </div>
      <label className="f">Max size per image (optional)</label>
      <div className="inline">
        <input type="number" placeholder="no limit" min="1" step="any" value={limit} onChange={(e) => setLimit(e.target.value)} />
        <select value={unit} onChange={(e) => setUnit(+e.target.value)}>
          <option value={1024}>KB</option><option value={1048576}>MB</option>
        </select>
      </div>
      <label className="f">Max width in pixels (optional)</label>
      <input type="number" placeholder="original" min="50" step="1" style={{ width: '100%' }} value={maxWidth} onChange={(e) => setMaxWidth(e.target.value)} />
      <button className="btn full" disabled={disabled} onClick={exportImages}>📷 Export pages as images</button>
      <p className="hint">With a size limit, quality and dimensions are lowered automatically until each image fits. PNG becomes JPG when a limit is set.</p>
    </div>
  );
}
