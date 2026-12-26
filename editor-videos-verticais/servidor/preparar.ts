// Confere e baixa o que falta para o editor funcionar neste computador. Só recebe arquivos; não envia nada.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { PROGRAMAS, RAIZ, TEMP } from './caminhos.ts';
import { extrairTar } from './tar.ts';

interface Componente { nome: string; para: string; versao: string; url: string; /** “sha256-…” ou “sha512-…”, em base64. */ integridade: string; mb: number; plataforma?: string; arquitetura?: string; destino: string; tipo: 'pacote' | 'programa'; opcional?: boolean }
const lista = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'componentes.json'), 'utf8')) as Componente[];
const win = process.platform === 'win32', arq = process.arch, serve = (c: Componente) => (!c.plataforma || c.plataforma === process.platform) && (!c.arquitetura || c.arquitetura === arq || (win && arq === 'arm64' && c.arquitetura === 'x64' && !lista.some((o) => o.nome === c.nome && o.arquitetura === arq)));

function pronto(c: Componente): boolean {
  if (c.tipo === 'programa') { const p = path.join(RAIZ, c.destino); return fs.existsSync(p) && spawnSync(p, ['-version'], { windowsHide: true }).status === 0; }
  try { return (JSON.parse(fs.readFileSync(path.join(RAIZ, c.destino, 'package.json'), 'utf8')) as { version: string }).version === c.versao; } catch { return false; }
}
const ffmpegDoSistema = () => { for (const f of [process.env.FFMPEG_CAMINHO, 'ffmpeg']) if (f) { const r = spawnSync(f, ['-hide_banner', '-encoders'], { windowsHide: true, encoding: 'utf8' }); if (r.status === 0 && /libx264/.test(r.stdout) && /\baac\b/.test(r.stdout)) return true; } return false; };

async function baixar(c: Componente) {
  fs.mkdirSync(TEMP, { recursive: true }); const parcial = path.join(TEMP, `componente-${c.nome.replace(/\W+/g, '-')}.parcial`), alvo = path.join(RAIZ, c.destino), linha = (t: string) => process.stdout.write(process.stdout.isTTY ? `\r  ${t}`.padEnd(74) : '');
  try {
    for (let vez = 1; ; vez++) {
      try {
        const r = await fetch(c.url, { redirect: 'follow' }); if (!r.ok || !r.body) throw new Error(`o servidor respondeu ${r.status}`);
        const [algo, esperado] = [c.integridade.slice(0, 6), c.integridade.slice(7)], h = createHash(algo), total = Number(r.headers.get('content-length')) || c.mb * 1e6; let n = 0;
        await pipeline(Readable.fromWeb(r.body as never), new Transform({ transform(b: Buffer, _e, ok) { h.update(b); n += b.length; linha(`${c.para}: ${(n / 1e6).toFixed(0)} de ${(total / 1e6).toFixed(0)} MB`); ok(null, b); } }), fs.createWriteStream(parcial));
        if (h.digest('base64') !== esperado) throw new Error('o arquivo chegou diferente do original'); break;
      } catch (e) { if (vez >= 3) throw e; linha(`${c.para}: tentando de novo…`); await new Promise((ok) => setTimeout(ok, 1500 * vez)); }
    }
    if (c.tipo === 'programa') { fs.mkdirSync(path.dirname(alvo), { recursive: true }); await pipeline(fs.createReadStream(parcial), createGunzip(), fs.createWriteStream(`${alvo}.novo`)); fs.rmSync(alvo, { force: true }); fs.renameSync(`${alvo}.novo`, alvo); if (!win) fs.chmodSync(alvo, 0o755); }
    else { const novo = `${alvo}.novo`; fs.rmSync(novo, { recursive: true, force: true }); await extrairTar([fs.createReadStream(parcial), createGunzip()], novo, { tirar: 1 }); fs.rmSync(alvo, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); fs.renameSync(novo, alvo); }
    if (!pronto(c)) throw new Error('o arquivo foi baixado, mas não abriu; um antivírus pode ter bloqueado'); if (c.mb >= 1) { linha(`${c.para}: pronto`); console.log(process.stdout.isTTY ? '' : `  ${c.para}: pronto`); }
  } finally { fs.rmSync(parcial, { force: true }); }
}

const [maior, menor] = process.versions.node.split('.').map(Number); if (maior < 20 || (maior === 20 && menor < 11)) { console.log(`\n  O Node.js instalado (${process.versions.node}) é antigo demais. Instale a versão atual em nodejs.org ou apague a pasta “programas” e abra de novo.\n`); process.exit(1); }
const faltam = lista.filter((c) => serve(c) && !pronto(c) && !(c.tipo === 'programa' && ffmpegDoSistema())); fs.mkdirSync(PROGRAMAS, { recursive: true });
if (faltam.length) {
  console.log(`\n  Primeira vez: baixando o que falta (${Math.round(faltam.reduce((a, c) => a + c.mb, 0))} MB). Depois disso, o editor abre sem internet.\n`);
  for (const c of faltam) try { await baixar(c); } catch (e) {
    const m = (e as Error).message, rede = /fetch failed|ENOTFOUND|ECONN|ETIMEDOUT|terminated|network/i.test(`${m} ${((e as Error).cause as Error | undefined)?.message ?? ''}`);
    if (c.opcional) { console.log(`\n  ${c.para} não foi instalado (${rede ? 'sem internet' : m}). O editor funciona sem isso.`); continue; }
    console.log(`\n\n  Não consegui preparar: ${c.para}.\n  ${rede ? 'Confira a internet e abra o INICIAR.bat de novo.' : `Motivo: ${m}.`}\n`); process.exit(1);
  }
}
