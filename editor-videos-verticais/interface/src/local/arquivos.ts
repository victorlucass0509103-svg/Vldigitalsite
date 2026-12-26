// Arquivos guardados (fotos, vídeos, sons, exportações) viram endereços que a página consegue usar.
// O endereço nasce quando o arquivo chega do armazenamento; quem desenha é avisado para se refazer.
import { Loja, criarUso } from '../nucleo/loja.ts';
import { lerBlob } from './banco.ts';

const enderecos = new Map<string, string>(), carregando = new Set<string>();
export const lojaArquivos = new Loja({ versao: 0 });
export const usarArquivos = criarUso(lojaArquivos);
const avisar = () => lojaArquivos.mudar((e) => ({ versao: e.versao + 1 }));

/** Endereço de um arquivo guardado, ou vazio enquanto ele é lido do armazenamento. */
export function enderecoGuardado(loja: 'arquivos' | 'trabalhos', chave: string): string {
  const k = `${loja}/${chave}`, pronto = enderecos.get(k); if (pronto) return pronto;
  if (!carregando.has(k)) {
    carregando.add(k);
    void lerBlob(loja, chave).then((b) => { carregando.delete(k); if (b) { enderecos.set(k, URL.createObjectURL(b)); avisar(); } }).catch(() => carregando.delete(k));
  }
  return '';
}
/** Mostra um arquivo recém-criado sem ir ao armazenamento de novo. */
export function mostrarArquivo(loja: 'arquivos' | 'trabalhos', chave: string, b: Blob) {
  const k = `${loja}/${chave}`, antigo = enderecos.get(k); if (antigo) URL.revokeObjectURL(antigo);
  enderecos.set(k, URL.createObjectURL(b)); avisar();
}
/** Libera a memória dos endereços de um projeto que foi fechado ou apagado. */
export function soltarArquivos(prefixo: string) {
  for (const [k, u] of [...enderecos]) if (k.slice(k.indexOf('/') + 1).startsWith(prefixo)) { URL.revokeObjectURL(u); enderecos.delete(k); }
}
