import { useState } from 'react';
import { compressPdf } from '../../lib/exporters.js';
import { fmt } from '../../lib/format.js';

export default function CompressPanel({ disabled, build, run, outName }) {
  const [size, setSize] = useState('500');
  const [unit, setUnit] = useState(1024);

  const compress = () => {
    const target = parseFloat(size) * unit;
    if (!(target > 0)) return alert('Enter a valid target size');
    run(async (report, addResult) => {
      const bytes = await build(report);
      if (bytes.length <= target) {
        report(`✅ Already under target (${fmt(bytes.length)}).`, 100);
        return addResult(new Blob([bytes], { type: 'application/pdf' }), outName + '.pdf', null, true);
      }
      const res = await compressPdf(bytes, target, report);
      if (!res) return report('❌ Target too small for these pages. Try a bigger size.');
      report(`✅ ${fmt(bytes.length)} → ${fmt(res.blob.size)} (${res.dpi} DPI, quality ${res.quality}%)`, 100);
      addResult(res.blob, outName + '-compressed.pdf', null, true);
    });
  };

  return (
    <div className="panel">
      <h3>2. Compress to size</h3>
      <div className="inline">
        <input type="number" min="1" step="any" value={size} onChange={(e) => setSize(e.target.value)} />
        <select value={unit} onChange={(e) => setUnit(+e.target.value)}>
          <option value={1024}>KB</option><option value={1048576}>MB</option>
        </select>
      </div>
      <button className="btn red full" disabled={disabled} onClick={compress}>🗜 Compress &amp; Download</button>
    </div>
  );
}
