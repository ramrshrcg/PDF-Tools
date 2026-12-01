export default function FileNamePanel({ value, onChange }) {
  return (
    <div className="panel">
      <h3>File name</h3>
      <div className="inline">
        <input type="text" className="text" placeholder="document" value={value} onChange={(e) => onChange(e.target.value)} />
        <span style={{ alignSelf: 'center' }}>.pdf</span>
      </div>
      <p className="hint">Auto-filled from the first file you upload. You can change it.</p>
    </div>
  );
}
