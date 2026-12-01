import { useCallback, useEffect, useState } from 'react';
import { useWorkspace } from './hooks/useWorkspace.js';
import { useTask } from './hooks/useTask.js';
import { useClipboardPaste, readClipboardImages } from './hooks/useClipboardPaste.js';
import { readFile } from './lib/sources.js';
import { buildPdf } from './lib/exporters.js';
import { baseName, safeName } from './lib/format.js';
import DropZone from './components/DropZone.jsx';
import Toolbar from './components/Toolbar.jsx';
import PageGrid from './components/PageGrid.jsx';
import EditorModal from './components/EditorModal.jsx';
import FileNamePanel from './components/panels/FileNamePanel.jsx';
import SavePdfPanel from './components/panels/SavePdfPanel.jsx';
import CompressPanel from './components/panels/CompressPanel.jsx';
import ImageExportPanel from './components/panels/ImageExportPanel.jsx';
import StatusPanel from './components/panels/StatusPanel.jsx';

export default function App() {
  const ws = useWorkspace();
  const task = useTask();
  const [fileName, setFileName] = useState('');
  const [imgSize, setImgSize] = useState('fit');
  const [editing, setEditing] = useState(null);

  /* ---- adding files ---- */
  const addFiles = useCallback(async (files) => {
    if (!files.length) return;
    const added = [];
    for (const f of files) {
      try {
        const { sources, pages } = await readFile(f, ws.newId, task.setStatus);
        ws.addSources(sources);
        added.push(...pages);
      } catch (e) {
        console.error(e);
        alert(`Could not load ${f.name}: ${e.message}`);
      }
    }
    setFileName((n) => n || baseName(files[0].name));
    ws.insertPages(added);
    task.setStatus(`Added ${added.length} page(s).`);
  }, [ws, task.setStatus]);

  const onEmptyPaste = useCallback(() => task.setStatus('Clipboard has no image. Copy an image or take a screenshot first.'), [task.setStatus]);
  useClipboardPaste(addFiles, { enabled: !editing, onEmpty: onEmptyPaste });

  const pasteButton = async () => {
    try {
      const files = await readClipboardImages();
      files.length ? addFiles(files) : task.setStatus('Clipboard has no image.');
    } catch {
      task.setStatus('Browser blocked clipboard access — press ⌘V / Ctrl+V instead.');
    }
  };

  /* ---- keyboard shortcuts ---- */
  useEffect(() => {
    const onKey = (e) => {
      if (editing || document.activeElement?.tagName === 'INPUT') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && ws.selected.size) { e.preventDefault(); ws.removePages(ws.selected); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); ws.undo(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ws, editing]);

  /* ---- export ---- */
  const build = (report) => buildPdf(ws.pages, ws.sources, imgSize, report);
  const exportProps = { disabled: !ws.pages.length || task.busy, build, run: task.run, outName: safeName(fileName) };

  return (
    <>
      <header>
        <h1>📄 PDF Workspace</h1>
        <small>Upload → edit pages → add images/PDFs → export. Everything stays in memory until you download.</small>
      </header>

      <div className="layout">
        <div className="work">
          <DropZone onFiles={addFiles} />
          <Toolbar
            count={ws.pages.length}
            selectedCount={ws.selected.size}
            canUndo={ws.canUndo}
            onPaste={pasteButton}
            onSelectAll={() => ws.setSelected(new Set(ws.pages.map((p) => p.id)))}
            onClear={() => ws.setSelected(new Set())}
            onRotate={() => ws.rotatePages(ws.selected)}
            onDelete={() => ws.removePages(ws.selected)}
            onUndo={ws.undo}
          />
          <PageGrid ws={ws} onEdit={setEditing} />
          <p className="hint">Click a page to select it (Shift/Ctrl/⌘ for multiple). Drag pages to reorder. Images become PDF pages automatically.</p>
        </div>

        <aside>
          <FileNamePanel value={fileName} onChange={setFileName} />
          <SavePdfPanel imgSize={imgSize} setImgSize={setImgSize} {...exportProps} />
          <CompressPanel {...exportProps} />
          <ImageExportPanel {...exportProps} />
          <StatusPanel status={task.status} progress={task.progress} results={task.results} />
        </aside>
      </div>

      {editing && (
        <EditorModal
          page={editing}
          source={ws.sources.get(editing.src)}
          newId={ws.newId}
          onStatus={task.setStatus}
          onClose={() => setEditing(null)}
          onApply={(newPages, newSources, msg) => {
            ws.addSources(newSources);
            ws.replacePage(editing.id, newPages);
            setEditing(null);
            task.setStatus(msg);
          }}
        />
      )}
    </>
  );
}
