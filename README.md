# PDF Tools

Free in-browser PDF workspace: compress to a target size, merge PDFs and images, remove/reorder/rotate pages, crop & split images, paste from clipboard, export pages as images with size limits.

Everything runs locally in your browser — files are never uploaded.

## Run locally

```bash
npm install
npm run dev      # development server at http://localhost:5173
npm run build    # production build in dist/
```

## Structure

```
src/
├── App.jsx                 wires everything together
├── lib/                    pure logic (no React)
│   ├── pdf.js              pdf.js setup + page rendering
│   ├── image.js            canvas helpers, fit-image-to-size
│   ├── sources.js          read files into pages, crop/split output
│   ├── exporters.js        build PDF, compress, PDF → images
│   └── format.js           sizes, file names
├── hooks/
│   ├── useWorkspace.js     pages, selection, undo
│   ├── useTask.js          status, progress, download results
│   └── useClipboardPaste.js
└── components/
    ├── DropZone, Toolbar, PageGrid, PageCard, EditorModal
    └── panels/             FileName, SavePdf, Compress, ImageExport, Status
```
# PDF-Tools

## Deploy

Live at https://pdf.ghimirerc.com.np (Cloudflare Workers static assets).

```bash
npm run deploy
```
