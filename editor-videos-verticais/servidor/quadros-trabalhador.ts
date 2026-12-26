// Desenha quadros em paralelo. Cada trabalhador recebe índices crescentes e devolve os pixels.
import { parentPort, workerData } from 'node:worker_threads';
import { createCanvas } from '@napi-rs/canvas';
import type { Ctx } from '../motor/desenho/base.ts';
import { midiasUsadas } from '../motor/pendencias.ts';
import { mapaMidias } from '../motor/quadro-midias.ts';
import { desenharCena } from '../motor/quadro.ts';
import { montagem } from '../motor/tempo.ts';
import { ALTURA, LARGURA, type Projeto, QPS } from '../motor/tipos.ts';
import { dentro } from './caminhos.ts';
import { LeitorDeClipe, RecursosNode } from './recursos-node.ts';

const { projeto: pr, versaoId, pasta } = workerData as { projeto: Projeto; versaoId: string; pasta: string };
const v = pr.versoes.find((x) => x.id === versaoId)!, ms = mapaMidias(pr.midias), m = montagem(v), rec = new RecursosNode(pasta, ms);
const tela = createCanvas(LARGURA, ALTURA), ctx = tela.getContext('2d') as unknown as Ctx;
let cenaAtual = -1, fila = rec.carregarImagens(midiasUsadas(pr, v));

async function quadro(i: number) {
  const t = i / QPS, c = m.cenas.find((x) => t < x.fim - 1e-6) ?? m.cenas[m.cenas.length - 1], tl = t - c.inicio, vis = c.cena.visual;
  if (c.indice !== cenaAtual) {
    cenaAtual = c.indice; rec.fechar();
    if (vis.tipo === 'clipe') {
      const mm = ms.get(vis.midiaId); if (!mm) throw new Error(`A cena “${c.cena.titulo}” perdeu o clipe.`);
      const L = mm.largura || LARGURA, A = mm.altura || ALTURA, k = Math.min(1, Math.max(LARGURA / L, ALTURA / A) * Math.max(1, vis.quadro.zoom)), par = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2);
      rec.clipes.set(mm.id, new LeitorDeClipe(dentro(pasta, mm.proxy ?? mm.arquivo), vis.de, vis.de + c.cena.duracao, par(L), par(A)));
    }
  }
  if (vis.tipo === 'clipe') await rec.clipes.get(vis.midiaId)!.preparar(Math.round(tl * QPS));
  desenharCena(ctx, pr, v, c, tl, rec);
  const px = new Uint8Array(tela.data()); // cópia transferível
  parentPort!.postMessage({ i, px }, [px.buffer]);
}
parentPort!.on('message', (i: number) => { fila = fila.then(() => quadro(i)).catch((e) => parentPort!.postMessage({ i, erro: (e as Error).message })); });
