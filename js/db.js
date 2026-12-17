// Almacenamiento local en el dispositivo (IndexedDB).
// Todo se guarda aquí; la nube será solo para sincronizar.

const DB_NAME = 'mi-cancionero';
const DB_VERSION = 1;
let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('songs')) db.createObjectStore('songs', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('notebooks')) db.createObjectStore('notebooks', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return open().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let result;
    Promise.resolve(fn(s)).then(r => { result = r; });
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

function reqP(r) {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

export const db = {
  getAll: store => tx(store, 'readonly', s => reqP(s.getAll())),
  put: (store, value) => tx(store, 'readwrite', s => { s.put(value); }),
  putMany: (store, values) => tx(store, 'readwrite', s => { values.forEach(v => s.put(v)); }),
  delete: (store, key) => tx(store, 'readwrite', s => { s.delete(key); }),
  clear: store => tx(store, 'readwrite', s => { s.clear(); }),
  getMeta: key => tx('meta', 'readonly', s => reqP(s.get(key))).then(r => r ? r.value : undefined),
  setMeta: (key, value) => tx('meta', 'readwrite', s => { s.put({ key, value }); }),
};
