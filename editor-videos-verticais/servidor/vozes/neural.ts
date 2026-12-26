import { type ChildProcess, fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PACOTES, vozLocal } from '../../motor/vozes.ts';
import { mudarTom } from '../../motor/audio.ts';
import { VOZES } from '../caminhos.ts';
import { roteiroIrmao } from '../processos.ts';

let filho: ChildProcess | null = null, contador = 0, ocioso: NodeJS.Timeout | undefined;
const espera = new Map<number, { ok: (r: { sr: number; x: Float32Array }) => void; nao: (e: Error) => void }>();

export const pastaDoPacote = (id: string, base = VOZES) => { const p = PACOTES.find((x) => x.id === id); return p ? path.join(base, p.pasta) : ''; };
export const pacoteInstalado = (id: string, base = VOZES) => { const p = PACOTES.find((x) => x.id === id); return !!p && fs.existsSync(path.join(base, p.pasta, p.modelo)) && fs.existsSync(path.join(base, p.pasta, 'tokens.txt')); };

function processo(): ChildProcess {
  if (filho?.connected) return filho;
  const f = fork(roteiroIrmao('vozes/processo-neural'), { stdio: ['ignore', 'ignore', 'pipe', 'ipc'], serialization: 'json' });
  let erro = '';
  f.stderr?.on('data', (d) => { erro = (erro + d).slice(-1500); });
  f.on('message', (m: { id: number; sr?: number; amostras?: string; erro?: string }) => {
    const e = espera.get(m.id); if (!e) return; espera.delete(m.id);
    if (m.erro) return e.nao(new Error(m.erro));
    const b = Buffer.from(m.amostras!, 'base64'); e.ok({ sr: m.sr!, x: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) });
  });
  f.on('exit', () => { if (filho === f) filho = null; for (const [, e] of espera) e.nao(new Error(`A voz local parou de responder. ${erro.split('\n').slice(-2).join(' ')}`.trim())); espera.clear(); });
  return (filho = f);
}

/** Gera a fala. O tom muda relendo a onda; a velocidade compensa para manter a duração. */
export async function sintetizarNeural(texto: string, vozId: string, velocidade = 1, tom = 1, base = VOZES): Promise<{ sr: number; x: Float32Array }> {
  const v = vozLocal(vozId), pac = PACOTES.find((p) => p.id === v?.pacote);
  if (!v || !pac) throw new Error('Voz desconhecida.');
  if (!pacoteInstalado(pac.id, base)) throw new Error(`Instale “${pac.nome}” para usar esta voz.`);
  clearTimeout(ocioso);
  const p = processo(), id = ++contador;
  const r = await new Promise<{ sr: number; x: Float32Array }>((ok, nao) => { espera.set(id, { ok, nao }); p.send({ id, motor: pac.motor, pasta: path.join(base, pac.pasta), modelo: pac.modelo, locutor: v.locutor, texto, velocidade: velocidade / tom }); });
  ocioso = setTimeout(fecharNeural, 180000); ocioso.unref();
  return { sr: r.sr, x: mudarTom(r.x, tom) };
}
export function fecharNeural() { clearTimeout(ocioso); filho?.disconnect(); filho = null; }
