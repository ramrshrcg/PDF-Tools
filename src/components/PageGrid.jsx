import { useRef, useState } from 'react';
import PageCard from './PageCard.jsx';

export default function PageGrid({ ws, onEdit }) {
  const { pages, sources, selected, setSelected } = ws;
  const lastClick = useRef(null);
  const [dragId, setDragId] = useState(null);

  const handleClick = (e, page, i) => {
    const next = new Set(selected);
    if (e.shiftKey && lastClick.current != null) {
      const a = pages.findIndex((p) => p.id === lastClick.current);
      for (let k = Math.min(a, i); k <= Math.max(a, i); k++) next.add(pages[k].id);
    } else if (e.metaKey || e.ctrlKey) {
      next.has(page.id) ? next.delete(page.id) : next.add(page.id);
    } else {
      const only = selected.size === 1 && selected.has(page.id);
      next.clear();
      if (!only) next.add(page.id);
    }
    lastClick.current = page.id;
    setSelected(next);
  };

  if (!pages.length) return <div id="grid"><div className="empty">No pages yet — add a PDF or images above.</div></div>;

  return (
    <div id="grid">
      {pages.map((p, i) => (
        <PageCard
          key={p.id}
          page={p}
          number={i + 1}
          kind={sources.get(p.src).kind}
          selected={selected.has(p.id)}
          dragging={dragId === p.id}
          onClick={(e) => handleClick(e, p, i)}
          onRotate={() => ws.rotatePages(new Set([p.id]))}
          onEdit={() => onEdit(p)}
          onRemove={() => ws.removePages(new Set([p.id]))}
          onDragStart={() => setDragId(p.id)}
          onDragEnd={() => setDragId(null)}
          onDropOn={(after) => dragId != null && ws.movePages(dragId, p.id, after)}
        />
      ))}
    </div>
  );
}
