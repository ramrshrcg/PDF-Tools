import { useCallback, useState } from 'react';

/** Status line, progress bar, download results and a busy flag for long-running jobs. */
export function useTask() {
  const [status, setStatus] = useState('Ready.');
  const [progress, setProgress] = useState(null);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  const report = useCallback((text, pct) => {
    setStatus(text);
    if (pct != null) setProgress(pct);
  }, []);

  /** Run an async job; it receives `report` and `addResult(blob, name, label, autoDownload)`. */
  const run = useCallback(async (job) => {
    setBusy(true);
    setResults([]);
    const addResult = (blob, name, label, auto = false) => {
      const url = URL.createObjectURL(blob);
      setResults((r) => [...r, { url, name, label: label || name, size: blob.size }]);
      if (auto) Object.assign(document.createElement('a'), { href: url, download: name }).click();
    };
    try {
      await job(report, addResult);
    } catch (e) {
      console.error(e);
      setStatus('❌ ' + e.message);
    } finally {
      setProgress(null);
      setBusy(false);
    }
  }, [report]);

  return { status, setStatus, progress, results, busy, run };
}
