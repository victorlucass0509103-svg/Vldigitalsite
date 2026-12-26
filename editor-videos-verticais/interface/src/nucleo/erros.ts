// Erros de conversa com o editor. Iguais no computador (servidor) e no iPhone (navegador).
export class ErroApi extends Error {
  codigo: number; detalhe?: unknown;
  constructor(codigo: number, m: string, detalhe?: unknown) { super(m); this.codigo = codigo; this.detalhe = detalhe; }
}
export const SEM_CONEXAO = 'O programa do editor foi fechado. Abra o INICIAR.bat outra vez; suas mudanças estão guardadas neste navegador.';
/** O código de acesso muda a cada abertura do programa; a página que ficou aberta no celular precisa do novo. */
export const SEM_CODIGO = 'O editor foi aberto de novo no computador. Digite o novo código para continuar.';
