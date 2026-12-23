/* Arquivos do usuário (imagens, modelos, HDR, música). A composição guarda só a referência; o conteúdo fica no IndexedDB. */
import { novoId } from '../base/nucleo.js';
export class Midias {
  constructor(banco) { this.banco = banco; this.itens = new Map(); this.aoCarregar = () => {}; }
  /** Guarda um arquivo e devolve a referência. */
  async guardar(arquivo, nome) { const id = 'm:' + novoId() + novoId(); const reg = { id, nome: nome || arquivo.name || 'arquivo', tipo: arquivo.type, blob: arquivo, criado: Date.now() }; await this.banco?.salvar('midias', reg); this.itens.set(id, { reg }); return id; }
  async registro(ref) { const i = this.itens.get(ref); if (i?.reg) return i.reg; const reg = await this.banco?.obter('midias', ref); if (reg) this.itens.set(ref, { ...i, reg }); return reg; }
  versao(ref) { const i = this.itens.get(ref); return i?.pronto ? 1 : i?.falhou ? 2 : 0; }
  /** Imagem pronta ou null; se ainda não carregou, começa a carregar e avisa por `aoCarregar`. */
  imagem(ref) { if (!ref) return null; const i = this.itens.get(ref); if (i?.img && i.pronto) return i.img; if (!i?.espera) this.carregar(ref, 'imagem'); return null; }
  dado(ref, tipo) { if (!ref) return null; const i = this.itens.get(ref); if (i?.pronto) return i.dado; if (!i?.espera) this.carregar(ref, tipo); return null; }
  carregar(ref, tipo = 'imagem') {
    if (!ref) return Promise.resolve(null);
    const i = this.itens.get(ref) || {}; if (i.espera) return i.espera; this.itens.set(ref, i);
    i.espera = (async () => {
      try {
        let url = ref.startsWith('demo:') ? (globalThis.DEMO || {})[ref.slice(5)] : ref, blob = null;
        if (ref.startsWith('m:')) { blob = (await this.registro(ref))?.blob; if (!blob) throw new Error('arquivo não encontrado'); }
        const j = this.itens.get(ref); if (j !== i) Object.assign(i, j, { espera: i.espera }); this.itens.set(ref, i);
        if (tipo === 'imagem') { if (blob) url = URL.createObjectURL(blob); const img = new Image(); img.src = url; await img.decode(); if (!img.naturalWidth) { img.width = 600; img.height = 600; } i.img = i.dado = img; }
        else i.dado = await Midias.leitores[tipo](await blob.arrayBuffer());
        i.pronto = true;
      } catch (e) { i.falhou = true; i.erro = e; }
      this.aoCarregar(ref, !!i.pronto); return i.dado || null;
    })();
    return i.espera;
  }
}
/* Leitores de formatos opcionais, registrados por quem os usa. */
Midias.leitores = {};
