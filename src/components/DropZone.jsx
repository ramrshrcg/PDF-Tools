import { useRef, useState } from 'react';

export default function DropZone({ onFiles }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };

  return (
    <>
      <div
        className={'drop' + (over ? ' over' : '')}
        onClick={() => input.current.click()}
        onDragOver={(e) => { stop(e); setOver(true); }}
        onDragEnter={(e) => { stop(e); setOver(true); }}
        onDragLeave={(e) => { stop(e); setOver(false); }}
        onDrop={(e) => { stop(e); setOver(false); onFiles([...e.dataTransfer.files]); }}
      >
        <strong>+ Add PDFs or Images</strong>
        <br />click, drag &amp; drop, or press <b>⌘V / Ctrl+V</b> to paste an image (you can keep adding more any time)
      </div>
      <input
        ref={input} type="file" accept="application/pdf,image/*" multiple hidden
        onChange={(e) => { onFiles([...e.target.files]); e.target.value = ''; }}
      />
    </>
  );
}
