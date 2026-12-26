import fs from 'node:fs';
import path from 'node:path';
/** Caminho do arquivo que roda em processo próprio: .ts no desenvolvimento, .mjs no pacote pronto. */
export function roteiroIrmao(nome: string): string {
  const ts = path.join(import.meta.dirname, `${nome}.ts`);
  if (fs.existsSync(ts)) return ts;
  return path.join(import.meta.dirname, `${path.basename(nome)}.mjs`);
}
