// Imagens, clipes e telas auxiliares do lado do servidor, com a mesma interface usada no navegador.
import { type Canvas, GlobalFonts, createCanvas, loadImage } from '@napi-rs/canvas';
import type { ChildProcess } from 'node:child_process';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Ctx } from '../motor/desenho/base.ts';
import type { Desenhavel, Recursos } from '../motor/desenho/palco.ts';
import { type Midia, QPS } from '../motor/tipos.ts';
import { RECURSOS, dentro } from './caminhos.ts';
import { exigirFfmpeg } from './ffmpeg.ts';

let fontes = false;
export function registrarFontes() { if (fontes) return; for (const [arq, nome] of [['Rubik.ttf', 'Rubik'], ['PatrickHand.ttf', 'Patrick Hand']]) GlobalFonts.register(fs.readFileSync(path.join(RECURSOS, 'fontes', arq)), nome); fontes = true; }
export const novaTela = (l: number, a: number) => { const canvas = createCanvas(l, a); return { canvas: canvas as unknown as Desenhavel, ctx: canvas.getContext('2d') as unknown as Ctx, bruto: canvas }; };

/** Entrega os quadros de um clipe em ordem, sem guardar o vídeo inteiro na memória. */
export class LeitorDeClipe {
  private p: ChildProcess | null = null; private sobra: Buffer[] = []; private bytes = 0; private fim = false; private acorda: (() => void) | null = null; private atual = -1; private erro = '';
  readonly tela: Canvas; private readonly tam: number;
  private arquivo: string; private de: number; private ate: number; private l: number; private a: number;
  constructor(arquivo: string, de: number, ate: number, l: number, a: number) { this.arquivo = arquivo; this.de = de; this.ate = ate; this.l = l; this.a = a; this.tela = createCanvas(l, a); this.tam = l * a * 4; }
  private abrir() {
    this.p = spawn(exigirFfmpeg(), ['-v', 'error', '-nostdin', '-ss', String(Math.max(0, this.de)), '-i', this.arquivo, '-t', String(this.ate - this.de + 0.2), '-map', '0:v:0', '-vf', `fps=${QPS},scale=${this.l}:${this.a}:flags=bicubic`, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'], { windowsHide: true });
    this.p.stdout!.on('data', (d: Buffer) => { this.sobra.push(d); this.bytes += d.length; if (this.bytes > this.tam * 6) this.p?.stdout?.pause(); this.acorda?.(); });
    this.p.stderr!.on('data', (d) => { this.erro += d; });
    this.p.on('close', () => { this.fim = true; this.acorda?.(); });
    this.p.on('error', (e) => { this.erro = e.message; this.fim = true; this.acorda?.(); });
  }
  /** Avança até o quadro pedido; depois do fim, mantém o último. */
  async preparar(indice: number) {
    if (!this.p) this.abrir();
    while (this.atual < indice) {
      while (this.bytes < this.tam && !this.fim) await new Promise<void>((r) => { this.acorda = r; });
      if (this.bytes < this.tam) { if (this.atual < 0) throw new Error(`Não foi possível ler o clipe ${path.basename(this.arquivo)}. ${this.erro}`.trim()); return; }
      const q = Buffer.concat(this.sobra); this.sobra = [q.subarray(this.tam)]; this.bytes = q.length - this.tam;
      if (this.bytes < this.tam * 3) this.p?.stdout?.resume();
      this.atual++;
      if (this.atual === indice) { const x = this.tela.getContext('2d'), img = x.createImageData(this.l, this.a); img.data.set(q.subarray(0, this.tam)); x.putImageData(img, 0, 0); }
    }
  }
  fechar() { this.p?.kill('SIGKILL'); this.p = null; }
}

export class RecursosNode implements Recursos {
  private imagens = new Map<string, Desenhavel>(); clipes = new Map<string, LeitorDeClipe>();
  private pasta: string; private midias: Map<string, Midia>;
  constructor(pasta: string, midias: Map<string, Midia>) { this.pasta = pasta; this.midias = midias; registrarFontes(); }
  async carregarImagens(ids: Iterable<string>) { for (const id of ids) { const m = this.midias.get(id); if (m && m.tipo === 'imagem' && !this.imagens.has(id)) this.imagens.set(id, (await loadImage(dentro(this.pasta, m.proxy ?? m.arquivo))) as unknown as Desenhavel); } }
  imagem(id: string) { return this.imagens.get(id) ?? null; }
  clipe(id: string) { return (this.clipes.get(id)?.tela as unknown as Desenhavel) ?? null; }
  tela(l: number, a: number) { return novaTela(l, a); }
  fechar() { for (const c of this.clipes.values()) c.fechar(); this.clipes.clear(); }
}
