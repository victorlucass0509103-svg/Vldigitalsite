// Lê arquivos .tar sem depender de programas do Windows. Só grava arquivos comuns dentro da pasta de destino.
import fs from 'node:fs';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const dentroDe = (base: string, nome: string) => { const alvo = path.resolve(base, nome); if (!alvo.startsWith(path.resolve(base) + path.sep)) throw new Error('O pacote tem um caminho inválido.'); return alvo; };
/** `origem` é a sequência de fluxos até chegar no tar puro. `tirar` descarta as primeiras pastas do caminho. */
export async function extrairTar(origem: (NodeJS.ReadableStream | NodeJS.ReadWriteStream)[], destino: string, op: { sinal?: AbortSignal; tirar?: number } = {}) {
  let sobra = Buffer.alloc(0), falta = 0, preenche = 0, fd: number | null = null, longo = '', arquivos = 0;
  const fechar = () => { if (fd !== null) fs.closeSync(fd); fd = null; }; fs.mkdirSync(destino, { recursive: true });
  const saida = new Transform({
    transform(b: Buffer, _e, ok) {
      try {
        let d = sobra.length ? Buffer.concat([sobra, b]) : b;
        while (d.length) {
          if (falta > 0) { const n = Math.min(falta, d.length); if (fd !== null) fs.writeSync(fd, d, 0, n); falta -= n; d = d.subarray(n); if (!falta) fechar(); continue; }
          if (preenche > 0) { const n = Math.min(preenche, d.length); preenche -= n; d = d.subarray(n); continue; }
          if (d.length < 512) break;
          const c = d.subarray(0, 512); d = d.subarray(512); if (c.every((x) => x === 0)) continue;
          const txt = (a: number, n: number) => { const f = c.indexOf(0, a); return c.toString('utf8', a, f < 0 || f > a + n ? a + n : f); }, tam = Number.parseInt(txt(124, 12).trim() || '0', 8), tipo = String.fromCharCode(c[156] || 48), pre = txt(257, 5) === 'ustar' ? txt(345, 155) : '';
          let nome = longo || (pre ? `${pre}/${txt(0, 100)}` : txt(0, 100)); preenche = (512 - (tam % 512)) % 512; falta = tam;
          if (tipo === 'L') { if (d.length < tam + preenche) { sobra = Buffer.concat([c, d]); falta = preenche = 0; return ok(); } longo = d.toString('utf8', 0, tam).replace(/\0.*$/s, ''); d = d.subarray(tam + preenche); falta = preenche = 0; continue; }
          longo = ''; nome = nome.replace(/^(?:\.\/)+/, ''); if (op.tirar) nome = nome.split('/').slice(op.tirar).join('/'); if (!nome) continue;
          const alvo = dentroDe(destino, nome);
          if (tipo === '5') fs.mkdirSync(alvo, { recursive: true }); else if (tipo === '0') { fs.mkdirSync(path.dirname(alvo), { recursive: true }); fd = fs.openSync(alvo, 'w'); arquivos++; if (!tam) fechar(); }
        }
        sobra = Buffer.from(d); ok();
      } catch (e) { ok(e as Error); }
    },
  });
  try { saida.resume(); await pipeline([...origem, saida], { signal: op.sinal }); } finally { fechar(); }
  if (falta > 0 || !arquivos) throw new Error('O pacote baixado está incompleto.');
}
