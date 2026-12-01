export default function SavePdfPanel({ imgSize, setImgSize, disabled, build, run, outName }) {
  const save = () => run(async (report, addResult) => {
    const bytes = await build(report);
    report('✅ PDF ready.', 100);
    addResult(new Blob([bytes], { type: 'application/pdf' }), outName + '.pdf', null, true);
  });

  return (
    <div className="panel">
      <h3>1. Save as PDF</h3>
      <label className="f">Image page size</label>
      <select value={imgSize} onChange={(e) => setImgSize(e.target.value)} style={{ width: '100%' }}>
        <option value="fit">Same as image</option>
        <option value="a4">A4</option>
        <option value="letter">Letter</option>
      </select>
      <button className="btn green full" disabled={disabled} onClick={save}>⬇ Download PDF</button>
      <p className="hint">PDF pages keep original quality and selectable text.</p>
    </div>
  );
}
