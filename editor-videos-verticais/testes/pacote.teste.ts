import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = path.resolve(import.meta.dirname, '..'), ler = (f: string) => fs.readFileSync(path.join(raiz, f));
describe('arquivos de início do Windows', () => {
  it.each(['INICIAR.bat', 'INICIAR COM CELULAR.bat'])('%s: sem acentos, com quebras de linha do Windows', (f) => { const b = ler(f); expect(b.every((x) => x < 128)).toBe(true); expect(b.toString().replace(/\r\n/g, '')).not.toContain('\n'); });
  it('INICIAR.bat: cada desvio aponta para um rótulo que existe uma vez, e o fluxo principal vem antes deles', () => {
    const l = ler('INICIAR.bat').toString().split('\r\n'), rotulos = l.filter((x) => /^:\w/.test(x)).map((x) => x.slice(1)), usos = l.flatMap((x) => [...x.matchAll(/(?:goto|call) :(\w+)/g)].map((m) => m[1]));
    expect(new Set(rotulos).size).toBe(rotulos.length); for (const u of usos) expect(rotulos, u).toContain(u); for (const r of rotulos) expect(usos, r).toContain(r);
    const i = (t: string) => (t.startsWith(':') ? l.indexOf(t) : l.findIndex((x) => x.includes(t))), ordem = ['if exist "programa\\servidor.mjs" goto :inicio', 'goto :semextrair', ':inicio', 'call :procurar', 'call :baixar', '"programa\\preparar.mjs"', '"programa\\servidor.mjs" %*', ':semextrair'].map(i); expect(ordem.every((x, k) => x > (ordem[k - 1] ?? -1)), ordem.join()).toBe(true);
    // antes de cada bloco de mensagem, a execução já saiu
    for (const r of ['procurar', 'baixar', 'semextrair', 'semprograma', 'semnode']) { let k = l.indexOf(`:${r}`) - 1; while (!l[k].trim()) k--; expect(l[k], r).toMatch(/^(?:exit \/b|goto )/); }
  });
  it('o script do Node confere a soma oficial da mesma versão que baixa', () => { const t = ler('servidor/baixar-node.ps1').toString(); expect(t).toMatch(/\$soma = '[0-9a-f]{64}'/); expect(t).toContain("https://nodejs.org/dist/$versao/win-x64/node.exe"); expect(t).toContain('Get-FileHash'); });
});
