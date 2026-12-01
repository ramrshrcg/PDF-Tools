import { useState } from 'react';

export default function PageCard({ page, number, kind, selected, dragging, onClick, onRotate, onEdit, onRemove, onDragStart, onDragEnd, onDropOn }) {
  const [side, setSide] = useState(null); // 'L' | 'R' while something is dragged over

  const btn = (fn) => (e) => { e.stopPropagation(); fn(); };

  return (
    <div
      className={['pg', selected && 'sel', dragging && 'dragging', side && 'drop' + side].filter(Boolean).join(' ')}
      draggable
      onClick={onClick}
      onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; onDragStart(); }}
      onDragEnd={() => { setSide(null); onDragEnd(); }}
      onDragOver={(e) => {
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        setSide(e.clientX > r.left + r.width / 2 ? 'R' : 'L');
      }}
      onDragLeave={() => setSide(null)}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDropOn(side === 'R'); setSide(null); }}
    >
      <span className="num">{number}</span>
      <span className={'tag ' + kind}>{kind === 'pdf' ? 'PDF' : 'IMG'}</span>
      <img src={page.thumb} style={{ transform: `rotate(${page.rot}deg)` }} alt="" draggable={false} />
      <div className="lbl" title={page.label}>{page.label}</div>
      <button className="r" title="Rotate" onClick={btn(onRotate)}>⟳</button>
      <button className="e" title="Crop / Split" onClick={btn(onEdit)}>✂ Edit</button>
      <button className="x" title="Remove" onClick={btn(onRemove)}>✕</button>
    </div>
  );
}
