/* Armazenamento local (IndexedDB): projetos, marcas e arquivos ficam só neste navegador.
   Versão 2: acrescenta as lojas do Motion Studio X. As lojas da versão 1 não são alteradas. */
(function () {
  'use strict';
  const LOJAS = ['projetos', 'marcas', 'composicoes', 'midias', 'meusModelos'];
  let db;
  const abrir = () => db || (db = new Promise((ok, erro) => {
    const r = indexedDB.open('estudio-motion', 2);
    r.onupgradeneeded = () => { for (const l of LOJAS) if (!r.result.objectStoreNames.contains(l)) r.result.createObjectStore(l, { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); };
    r.onerror = () => { db = null; erro(r.error); };
    r.onblocked = () => { db = null; erro(new Error('Feche as outras abas do estúdio e recarregue esta página.')); };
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
    obter: (l, id) => op(l, 'readonly', s => s.get(id)),
    salvar: (l, v) => op(l, 'readwrite', s => s.put(v)),
    apagar: (l, id) => op(l, 'readwrite', s => s.delete(id)),
  };
})();
