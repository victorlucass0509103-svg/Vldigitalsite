// Abre o editor de verdade, com dados temporários, em um navegador controlado.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
export const RAIZ = path.resolve(import.meta.dirname, '../..');
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { console.error('Instale o Playwright para rodar estes testes: npm i -D playwright && npx playwright install chromium'); process.exit(2); }
export const PEDIDO = 'Tenho um suporte dobrável para celular. Quero cinco histórias diferentes, com humor de família e voz natural em português. Em uma delas, o celular está apoiado numa caneca e alguém resolve pegar o café. Mostre como o suporte abre e como dá para mudar a inclinação.';
const exigir = createRequire(path.join(RAIZ, 'package.json')); const achar = () => { for (const f of [process.env.FFMPEG_CAMINHO, () => exigir('ffmpeg-static'), 'ffmpeg']) { try { const c = typeof f === 'function' ? f() : f; if (c && spawnSync(c, ['-version']).status === 0) return c; } catch { /* tenta o próximo */ } } throw new Error('FFmpeg não encontrado'); };
export const FFMPEG = achar();
export const ff = (...a) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...a], { maxBuffer: 1 << 28 }); if (r.status) throw new Error(r.stderr.toString()); return r.stdout; };
export const sonda = (f) => spawnSync(FFMPEG, ['-hide_banner', '-i', f]).stderr.toString();
export function certo(ok, texto) { if (!ok) throw new Error(`Não confere: ${texto}`); }
export const igual = (a, b, texto) => certo(JSON.stringify(a) === JSON.stringify(b), `${texto}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

export async function abrir({ vozes, args = [], argumentos = [] } = {}) {
  const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'editor-e2e-')), pronto = path.join(RAIZ, 'programa/servidor.mjs'), roteiro = process.env.FONTES || !fs.existsSync(pronto) ? path.join(RAIZ, 'servidor/index.ts') : pronto; if (vozes) fs.symlinkSync(vozes, path.join(dados, 'vozes-locais'));
  let porta = 0, srv, dito = ''; const ligar = (p = 5000 + Math.floor(Math.random() * 9000)) => new Promise((ok, nao) => { porta = p; srv = spawn(process.execPath, [roteiro, '--sem-abrir', `--porta=${p}`, ...argumentos], { env: { ...process.env, EDITOR_DADOS: dados, EDITOR_RAIZ: RAIZ }, stdio: ['ignore', 'pipe', 'pipe'] }); let e = ''; srv.stderr.on('data', (d) => { e += d; erros.push(String(d)); }); srv.stdout.on('data', (d) => { dito += d; const m = String(d).match(/localhost:(\d+)/); if (m) { porta = +m[1]; ok(); } }); srv.on('exit', (c) => nao(new Error(`o servidor fechou (${c}) ${e}`))); }), erros = [], desligar = () => new Promise((ok) => { srv.removeAllListeners('exit'); srv.on('exit', ok); srv.kill('SIGTERM'); });
  await ligar(); const nav = await pw.chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' }, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...args] }), ctxs = [];
  const pagina = async (op = {}) => { const c = await nav.newContext({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR', permissions: ['clipboard-read', 'clipboard-write', 'camera', 'microphone'], acceptDownloads: true, ...op }); ctxs.push(c); const p = await c.newPage(); p.on('pageerror', (e) => erros.push(`[página] ${e.stack}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_CONNECTION/.test(m.text())) erros.push(`[console] ${m.text()}`); }); await p.goto(`http://localhost:${porta}`); return p; };
  const api = async (m, u, corpo) => { const r = await fetch(`http://localhost:${porta}${u}`, { method: m, body: corpo && JSON.stringify(corpo) }); return r.json(); };
  return { codigo: () => [...dito.matchAll(/Código de acesso: (\d+)/g)].pop()?.[1], dados, pagina, api, erros, desligar, ligar: () => ligar(porta), novoArquivo: (n) => path.join(dados, n), get porta() { return porta; }, fechar: async () => { await nav.close(); if (srv.exitCode === null) await desligar(); fs.rmSync(dados, { recursive: true, force: true, maxRetries: 5 }); } };
}
export const idDoProjeto = (p) => p.url().match(/#\/([\w-]+)/)[1];
/** Espera o salvamento automático e lê do disco o que ficou gravado. */
export async function noDisco(e, p) { await p.waitForFunction(() => /Salvo/.test(document.querySelector('.situacao')?.textContent ?? '') || !!document.querySelector('.situacao-salvo')); return e.api('GET', `/api/projetos/${idDoProjeto(p)}`); }
export const pedir = async (p, texto) => { const c = p.getByLabel('Peça uma mudança por escrito').first(); await c.fill(texto); await c.press('Enter'); await p.waitForTimeout(250); };
export const criarVersoes = async (p, texto = PEDIDO, formato = 0, quantas) => { await p.getByLabel('O que deve acontecer no vídeo?').fill(texto); await p.locator('.formato').nth(formato).click(); await p.getByRole('button', { name: 'Montar a ficha' }).click(); await p.waitForSelector('.ficha'); if (quantas) await p.getByRole('radio', { name: String(quantas), exact: true }).check({ force: true }); await p.getByRole('button', { name: /^Criar vers/ }).click(); await p.waitForSelector('.proposta'); };
export const duracao = (v) => v.cenas.reduce((a, c) => a + c.duracao, 0);
