export const fmt = (b) => (b >= 1048576 ? (b / 1048576).toFixed(2) + ' MB' : (b / 1024).toFixed(1) + ' KB');
export const baseName = (n) => n.replace(/\.[^.]+$/, '');
export const safeName = (n) => (n.trim() || 'document').replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]/g, '_');
export const stamp = () => new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
