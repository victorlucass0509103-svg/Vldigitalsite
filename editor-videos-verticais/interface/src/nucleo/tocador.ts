// Relógio da prévia. Quem marca o tempo é a placa de som, então imagem e voz não se separam.
import { type EventoAudio, type PlanoAudio, planoDeAudio } from '../../../motor/mixagem.ts';
import { mapaMidias } from '../../../motor/quadro-midias.ts';
import { falasNoTempo, montagem } from '../../../motor/tempo.ts';
import { QPS, type Projeto, type Versao } from '../../../motor/tipos.ts';
import { lojaArquivos } from '../local/arquivos.ts';
import { carregarSom, contexto, enderecoDaFonte, liberarFala, pararSolto, saida } from './som.ts';

type Ouvinte = (t: number) => void;
class Tocador {
  tempo = 0; tocando = false; carregando = false; duracao = 0; vozDoSistema = false;
  versaoId: string | null = null;
  private pr: Projeto | null = null; private v: Versao | null = null; private plano: PlanoAudio = { duracao: 0, eventos: [] };
  private ouvintes = new Set<Ouvinte>(); private estados = new Set<() => void>(); private nos: AudioBufferSourceNode[] = []; private saidas: GainNode[] = []; private falas: ReturnType<typeof setTimeout>[] = [];
  constructor() { lojaArquivos.ouvir(() => { if (this.pr && this.v) this.preparar(); }); }
  private base = 0; private de = 0; private ate = 0; private quadro = 0; private vez = 0; private reagenda: ReturnType<typeof setTimeout> | undefined; private relogioProprio = false;

  ouvir(o: Ouvinte) { this.ouvintes.add(o); return () => { this.ouvintes.delete(o); }; }
  ouvirEstado = (o: () => void) => { this.estados.add(o); return () => { this.estados.delete(o); }; };
  private dizer() { for (const o of this.ouvintes) o(this.tempo); }
  private mudou() { for (const o of this.estados) o(); }

  /** Recebe a versão atual. Se estiver tocando, o som é reagendado sem parar a imagem. */
  definir(pr: Projeto, v: Versao) {
    if (this.pr === pr && this.v === v) return; const outra = this.versaoId !== v.id;
    this.pr = pr; this.v = v; this.versaoId = v.id; this.duracao = montagem(v).duracao;
    if (outra) { this.pausar(); this.tempo = 0; this.plano = planoDeAudio(pr, v); this.preparar(); this.dizer(); this.mudou(); return; }
    const antes = JSON.stringify(this.plano); this.plano = planoDeAudio(pr, v); if (this.tempo > this.duracao) this.irPara(this.duracao);
    if (JSON.stringify(this.plano) !== antes) { this.preparar(); if (this.tocando) { clearTimeout(this.reagenda); this.reagenda = setTimeout(() => { if (this.tocando) void this.tocar(this.tempo, this.ate >= this.duracao - 0.05 ? undefined : this.ate); }, 120); } }
    this.dizer();
  }
  private urls() { const ms = mapaMidias(this.pr?.midias ?? []); return this.plano.eventos.map((e) => [e, enderecoDaFonte(e.fonte, this.pr?.id ?? '', ms)] as const); }
  private preparar() { if (typeof AudioContext === 'undefined') return; for (const [, u] of this.urls()) if (u) void carregarSom(u); }

  async tocar(de = this.tempo >= this.duracao - 0.04 ? 0 : this.tempo, ate = this.duracao) {
    if (!this.pr || !this.duracao) return; const vez = ++this.vez; pararSolto(); this.calar(); if (this.vozDoSistema) liberarFala(); const seguia = this.tocando;
    this.tocando = true; if (!seguia) { this.tempo = de; this.carregando = true; this.mudou(); this.dizer(); }
    const c = contexto(); await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 400))]);
    const prontos = await Promise.all(this.urls().filter(([e, u]) => u && e.em < ate && e.em + e.duracao > de).map(async ([e, u]) => [e, await carregarSom(u!)] as const));
    if (vez !== this.vez) return; if (seguia) de = Math.max(de, this.tempo);
    this.relogioProprio = c.state !== 'running'; const ini = c.currentTime + 0.07; this.base = this.relogioProprio ? performance.now() / 1000 + 0.07 : ini; this.de = de; this.ate = ate; this.carregando = false;
    if (!this.relogioProprio) for (const [e, b] of prontos) if (b) this.agendar(c, e, b, ini, de, ate);
    if (this.vozDoSistema) this.agendarSistema(de, ate); this.mudou(); cancelAnimationFrame(this.quadro); this.andar();
  }
  private agendar(c: AudioContext, e: EventoAudio, b: AudioBuffer, ini: number, de: number, ate: number) {
    const fim = Math.min(e.em + (e.laco ? e.duracao : Math.min(e.duracao, b.duration - e.corteDe)), ate), x0 = Math.max(0, de - e.em); if (e.em + x0 >= fim) return;
    const s = c.createBufferSource(), g = c.createGain(), f = c.createGain(), quando = ini + e.em + x0 - de, T = (x: number) => ini + e.em + x - de, pos = e.corteDe + x0;
    s.buffer = b; s.loop = e.laco; s.connect(g).connect(f).connect(saida());
    const valor = (x: number) => { let r = e.pontos[0][1]; for (let i = 1; i < e.pontos.length; i++) { const [t0, g0] = e.pontos[i - 1], [t1, g1] = e.pontos[i]; if (x <= t1) return t1 > t0 ? g0 + ((g1 - g0) * Math.max(0, x - t0)) / (t1 - t0) : g1; r = g1; } return r; };
    g.gain.setValueAtTime(valor(x0), quando); for (const [t, v] of e.pontos) if (t > x0) g.gain.linearRampToValueAtTime(v, T(t));
    const d = fim - e.em, borda = (x: number) => Math.min(1, e.entrada ? x / e.entrada : 1); f.gain.setValueAtTime(borda(x0), quando); if (e.entrada > x0) f.gain.linearRampToValueAtTime(1, T(e.entrada));
    if (e.saida && fim < ate + 1e-6 && d > e.saida) { f.gain.setValueAtTime(1, Math.max(quando, T(d - e.saida))); f.gain.linearRampToValueAtTime(0, T(d)); }
    s.start(quando, e.laco ? pos % b.duration : pos); s.stop(T(d)); this.nos.push(s); this.saidas.push(f);
  }
  /** Voz do computador: serve só para ouvir o ritmo e não entra no arquivo. */
  private agendarSistema(de: number, ate: number) {
    if (!('speechSynthesis' in window) || !this.v) return; const vozes = speechSynthesis.getVoices().filter((x) => /^pt(-|_)?br/i.test(x.lang));
    for (const f of falasNoTempo(this.v)) if (f.fala.origem === 'sem-voz' && f.fala.texto && f.de >= de - 0.05 && f.de < ate) this.falas.push(setTimeout(() => { const u = new SpeechSynthesisUtterance(f.fala.texto); u.lang = 'pt-BR'; if (vozes.length) u.voice = vozes[Math.max(0, this.v!.elenco.findIndex((x) => x.id === f.fala.quem)) % vozes.length]; u.rate = 1.1; speechSynthesis.speak(u); }, Math.max(0, (f.de - de) * 1000 + 70)));
  }
  private calar() { for (const s of this.nos) { try { s.stop(); } catch { /* não chegou a tocar */ } s.disconnect(); } for (const g of this.saidas) g.disconnect(); this.nos = []; this.saidas = []; for (const t of this.falas) clearTimeout(t); this.falas = []; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  private andar = () => {
    if (!this.tocando) return; const c = contexto(), agora = this.relogioProprio ? performance.now() / 1000 : c.currentTime - (c.outputLatency || c.baseLatency || 0);
    this.tempo = Math.max(this.de, Math.min(this.ate, this.de + agora - this.base)); this.dizer();
    if (this.tempo >= this.ate - 1e-3) { this.pausar(); return; }
    this.quadro = requestAnimationFrame(this.andar);
  };
  pausar() { if (!this.tocando) return; this.vez++; this.tocando = false; this.carregando = false; cancelAnimationFrame(this.quadro); clearTimeout(this.reagenda); this.calar(); this.mudou(); this.dizer(); }
  alternar() { if (this.tocando) this.pausar(); else void this.tocar(); }
  irPara(t: number) { const x = Math.max(0, Math.min(this.duracao, t)); if (this.tocando) { this.tempo = x; void this.tocar(x); return; } this.tempo = x; this.dizer(); }
  quadroA(n: number) { if (this.tocando) this.pausar(); this.irPara(Math.round(this.tempo * QPS + n) / QPS); }
}
export const tocador = new Tocador();
if (typeof window !== 'undefined') Object.assign(window, { tocadorDoEditor: tocador });
