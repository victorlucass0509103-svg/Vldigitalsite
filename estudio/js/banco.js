/* Armazenamento local (IndexedDB): projetos e marcas ficam só neste navegador. */
(function () {
  'use strict';
  let db;
  const abrir = () => db || (db = new Promise((ok, erro) => {
    const r = indexedDB.open('estudio-motion', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('projetos', { keyPath: 'id' }); r.result.createObjectStore('marcas', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { db = null; erro(r.error); };
  }));
  async function op(loja, modo, fn) {
    const b = await abrir();
    return new Promise((ok, erro) => {
      const tx = b.transaction(loja, modo), req = fn(tx.objectStore(loja));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = tx.onabort = () => erro(tx.error);
    });
  }
  window.Banco = {
    listar: l => op(l, 'readonly', s => s.getAll()),
    salvar: (l, v) => op(l, 'readwrite', s => s.put(v)),
    apagar: (l, id) => op(l, 'readwrite', s => s.delete(id)),
  };
})();
