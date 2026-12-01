import { useCallback, useRef, useState } from 'react';

/**
 * Holds the in-memory workspace: sources (raw file bytes, never re-rendered),
 * the ordered page list, the selection, and an undo history.
 */
export function useWorkspace() {
  const sources = useRef(new Map());
  const nextId = useRef(0);
  const newId = useCallback(() => ++nextId.current, []);

  const [pages, setPages] = useState([]);
  const pagesRef = useRef(pages);
  const [selected, setSelected] = useState(() => new Set());
  const [history, setHistory] = useState([]);

  /** Apply a change to the page list and record the previous state for undo. */
  const commit = useCallback((fn) => {
    const prev = pagesRef.current;
    const next = fn(prev);
    if (next === prev) return;
    pagesRef.current = next;
    setHistory((h) => [...h.slice(-29), prev]);
    setPages(next);
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      pagesRef.current = prev;
      setPages(prev);
      setSelected(new Set());
      return h.slice(0, -1);
    });
  }, []);

  const addSources = useCallback((entries) => entries.forEach(([id, s]) => sources.current.set(id, s)), []);

  /** Insert pages after the last selected page (or at the end). */
  const insertPages = useCallback((newPages) => {
    commit((prev) => {
      let at = prev.length;
      const idx = prev.map((p, i) => (selected.has(p.id) ? i : -1)).filter((i) => i >= 0);
      if (idx.length) at = Math.max(...idx) + 1;
      return [...prev.slice(0, at), ...newPages, ...prev.slice(at)];
    });
  }, [commit, selected]);

  const removePages = useCallback((ids) => {
    commit((prev) => prev.filter((p) => !ids.has(p.id)));
    setSelected((s) => new Set([...s].filter((id) => !ids.has(id))));
  }, [commit]);

  const rotatePages = useCallback((ids) => {
    commit((prev) => prev.map((p) => (ids.has(p.id) ? { ...p, rot: (p.rot + 90) % 360 } : p)));
  }, [commit]);

  const replacePage = useCallback((id, newPages) => {
    commit((prev) => prev.flatMap((p) => (p.id === id ? newPages : [p])));
    setSelected(new Set());
  }, [commit]);

  /** Move the dragged page (or the whole selection, if it's selected) next to target. */
  const movePages = useCallback((dragId, targetId, after) => {
    commit((prev) => {
      const moving = selected.has(dragId) ? prev.filter((p) => selected.has(p.id)) : prev.filter((p) => p.id === dragId);
      if (moving.some((p) => p.id === targetId)) return prev;
      const rest = prev.filter((p) => !moving.includes(p));
      const at = rest.findIndex((p) => p.id === targetId) + (after ? 1 : 0);
      return [...rest.slice(0, at), ...moving, ...rest.slice(at)];
    });
  }, [commit, selected]);

  return {
    sources: sources.current, newId, pages, selected, setSelected,
    canUndo: history.length > 0, undo, addSources, insertPages, removePages, rotatePages, replacePage, movePages,
  };
}
