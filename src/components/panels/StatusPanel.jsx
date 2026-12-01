import { fmt } from '../../lib/format.js';

export default function StatusPanel({ status, progress, results }) {
  return (
    <div className="panel">
      {progress != null && <progress max="100" value={progress} style={{ display: 'block' }} />}
      <div className="status">{status}</div>
      {results.map((r) => (
        <a key={r.url} className="dl" href={r.url} download={r.name}>⬇ {r.label} ({fmt(r.size)})</a>
      ))}
    </div>
  );
}
