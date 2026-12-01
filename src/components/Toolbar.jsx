export default function Toolbar({ count, selectedCount, canUndo, onPaste, onSelectAll, onClear, onRotate, onDelete, onUndo }) {
  return (
    <div className="toolbar">
      <button className="btn" onClick={onPaste}>📋 Paste image</button>
      <button className="btn" onClick={onSelectAll}>Select all</button>
      <button className="btn" onClick={onClear}>Clear selection</button>
      <button className="btn" onClick={onRotate} disabled={!selectedCount}>⟳ Rotate selected</button>
      <button className="btn red" onClick={onDelete} disabled={!selectedCount}>🗑 Remove selected</button>
      <button className="btn" onClick={onUndo} disabled={!canUndo}>↶ Undo</button>
      <span className="hint">{count ? `${count} page(s)${selectedCount ? ` · ${selectedCount} selected` : ''}` : ''}</span>
    </div>
  );
}
