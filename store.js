// MoveBeat - archivio locale (sul computer) delle coreografie e delle canzoni.
// Le canzoni restano solo sul tuo computer: non vengono caricate su internet.
// Coreografia: { id, title, artist, bpm, offset, duration, moves:[{t, g}], hasAudio, audioName, createdAt }
//   t = secondi dall'inizio della canzone, g = 1 se è una mossa d'oro.
(function (global) {
  'use strict';
  const DB_NAME = 'movebeat', DB_VERSION = 2;
  let dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('choreos')) db.createObjectStore('choreos', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio');
        if (!db.objectStoreNames.contains('poses')) db.createObjectStore('poses');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  }

  function run(storeName, mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const st = tx.objectStore(storeName);
      const r = fn(st);
      tx.oncomplete = () => resolve(r && r.result !== undefined ? r.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }

  function newId() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  global.MoveStore = {
    newId,
    list() { return run('choreos', 'readonly', (s) => s.getAll()).then((l) => (l || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))); },
    get(id) { return run('choreos', 'readonly', (s) => s.get(id)); },
    save(choreo) { return run('choreos', 'readwrite', (s) => s.put(choreo)); },
    remove(id) {
      return open().then((db) => new Promise((resolve, reject) => {
        const tx = db.transaction(['choreos', 'audio', 'poses'], 'readwrite');
        tx.objectStore('choreos').delete(id);
        tx.objectStore('audio').delete(id);
        tx.objectStore('poses').delete(id);
        tx.objectStore('poses').delete(id + '#mask');
        tx.objectStore('poses').delete(id + '#bg');
        tx.objectStore('poses').delete(id + '#icons');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      }));
    },
    saveAudio(id, blob) { return run('audio', 'readwrite', (s) => s.put(blob, id)); },
    savePose(id, data) { return run('poses', 'readwrite', (s) => s.put(data, id)); },
    saveMask(id, data) { return run('poses', 'readwrite', (s) => s.put(data, id + '#mask')); },
    saveBg(id, blob) { return run('poses', 'readwrite', (st) => st.put(blob, id + '#bg')); },
    getBg(id) { return run('poses', 'readonly', (st) => st.get(id + '#bg')); },
    delBg(id) { return run('poses', 'readwrite', (st) => st.delete(id + '#bg')); },
    saveIcons(id, obj) { return run('poses', 'readwrite', (st) => (obj && Object.keys(obj).length ? st.put(obj, id + '#icons') : st.delete(id + '#icons'))); },
    getIcons(id) { return run('poses', 'readonly', (st) => st.get(id + '#icons')); },
    getMask(id) { return run('poses', 'readonly', (s) => s.get(id + '#mask')); },
    getPose(id) { return run('poses', 'readonly', (s) => s.get(id)); },
    getAudio(id) { return run('audio', 'readonly', (s) => s.get(id)); },
  };
})(window);
